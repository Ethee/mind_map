// ABOUTME: Decides which directory entries to skip when walking (skip-set, dotfiles, .gitignore).
// ABOUTME: The skip-set and .gitignore are gated by ShowIgnored; dotfiles by ShowHidden.
package tree

import (
	"os"
	"path/filepath"
	"strings"

	ignore "github.com/sabhiram/go-gitignore"
)

// defaultSkipDirs are heavy/noise directories hidden unless ShowIgnored is set.
var defaultSkipDirs = map[string]bool{
	".git":         true,
	".svn":         true,
	".hg":          true,
	".idea":        true,
	".dolt":        true,
	".next":        true,
	".cache":       true,
	"node_modules": true,
	"vendor":       true,
	"target":       true,
	"dist":         true,
	"build":        true,
	"__pycache__":  true,
}

func shouldSkip(name string, isDir bool, root, childPath string, gi *ignore.GitIgnore, opts FilterOptions) bool {
	if !opts.ShowHidden && strings.HasPrefix(name, ".") {
		return true
	}
	if !opts.ShowIgnored {
		if isDir && defaultSkipDirs[name] {
			return true
		}
		if gi != nil {
			if rel, err := filepath.Rel(root, childPath); err == nil {
				if gi.MatchesPath(filepath.ToSlash(rel)) {
					return true
				}
			}
		}
	}
	return false
}

func loadGitIgnore(root string) *ignore.GitIgnore {
	path := filepath.Join(root, ".gitignore")
	if _, err := os.Stat(path); err != nil {
		return nil
	}
	gi, err := ignore.CompileIgnoreFile(path)
	if err != nil {
		return nil
	}
	return gi
}
