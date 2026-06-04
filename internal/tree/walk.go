// ABOUTME: Recursively walks a directory into a TreeNode graph for the 3D visualizer.
// ABOUTME: Applies filtering (skip-set, dotfiles, .gitignore) and never follows symlinks.
package tree

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"

	ignore "github.com/sabhiram/go-gitignore"
)

type NodeType string

const (
	Dir  NodeType = "dir"
	File NodeType = "file"
)

type TreeNode struct {
	Name     string      `json:"name"`
	Path     string      `json:"path"`
	Type     NodeType    `json:"type"`
	Size     int64       `json:"size"`
	Ext      string      `json:"ext"`
	Children []*TreeNode `json:"children,omitempty"`
}

type FilterOptions struct {
	ShowHidden  bool
	ShowIgnored bool
}

// Walk builds the tree rooted at the given directory, applying filtering options.
func Walk(root string, opts FilterOptions) (*TreeNode, error) {
	abs, err := filepath.Abs(root)
	if err != nil {
		return nil, err
	}
	info, err := os.Stat(abs)
	if err != nil {
		return nil, err
	}
	if !info.IsDir() {
		return nil, fmt.Errorf("root %q is not a directory", abs)
	}

	var gi *ignore.GitIgnore
	if !opts.ShowIgnored {
		gi = loadGitIgnore(abs)
	}

	node := &TreeNode{Name: info.Name(), Path: abs, Type: Dir}
	walkDir(node, abs, abs, gi, opts)
	return node, nil
}

func walkDir(parent *TreeNode, root, dirPath string, gi *ignore.GitIgnore, opts FilterOptions) {
	entries, err := os.ReadDir(dirPath)
	if err != nil {
		// Unreadable directory: leave it as an empty branch rather than failing the whole walk.
		return
	}
	sortEntries(entries)

	for _, entry := range entries {
		name := entry.Name()
		childPath := filepath.Join(dirPath, name)
		isDir := entry.IsDir()
		if shouldSkip(name, isDir, root, childPath, gi, opts) {
			continue
		}
		// Symlinks are listed as leaves and never traversed (avoids cycles).
		if entry.Type()&os.ModeSymlink != 0 {
			isDir = false
		}

		if isDir {
			child := &TreeNode{Name: name, Path: childPath, Type: Dir}
			parent.Children = append(parent.Children, child)
			walkDir(child, root, childPath, gi, opts)
			continue
		}

		var size int64
		if fi, err := entry.Info(); err == nil {
			size = fi.Size()
		}
		parent.Children = append(parent.Children, &TreeNode{
			Name: name,
			Path: childPath,
			Type: File,
			Size: size,
			Ext:  extOf(name),
		})
	}
}

func sortEntries(entries []os.DirEntry) {
	sort.SliceStable(entries, func(i, j int) bool {
		di, dj := entries[i].IsDir(), entries[j].IsDir()
		if di != dj {
			return di // directories first
		}
		return strings.ToLower(entries[i].Name()) < strings.ToLower(entries[j].Name())
	})
}

func extOf(name string) string {
	return strings.ToLower(strings.TrimPrefix(filepath.Ext(name), "."))
}
