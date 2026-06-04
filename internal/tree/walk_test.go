// ABOUTME: Tests for directory walking and filtering (skip-set, dotfiles, .gitignore, symlinks).
// ABOUTME: Builds temp directory trees and asserts which entries survive filtering.
package tree

import (
	"os"
	"path/filepath"
	"testing"
)

func mkfile(t *testing.T, path, content string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
}

func childNames(n *TreeNode) map[string]*TreeNode {
	m := make(map[string]*TreeNode, len(n.Children))
	for _, c := range n.Children {
		m[c.Name] = c
	}
	return m
}

func TestWalkFiltersDefaults(t *testing.T) {
	root := t.TempDir()
	mkfile(t, filepath.Join(root, "main.go"), "package main")
	mkfile(t, filepath.Join(root, ".gitignore"), "ignored.txt\n")
	mkfile(t, filepath.Join(root, "ignored.txt"), "x")
	mkfile(t, filepath.Join(root, ".hidden"), "x")
	mkfile(t, filepath.Join(root, "node_modules", "pkg", "index.js"), "x")
	mkfile(t, filepath.Join(root, "src", "app.ts"), "x")

	node, err := Walk(root, FilterOptions{})
	if err != nil {
		t.Fatal(err)
	}
	names := childNames(node)
	for _, gone := range []string{"node_modules", ".hidden", "ignored.txt", ".gitignore"} {
		if _, ok := names[gone]; ok {
			t.Errorf("expected %q to be filtered out", gone)
		}
	}
	for _, kept := range []string{"main.go", "src"} {
		if _, ok := names[kept]; !ok {
			t.Errorf("expected %q to be present", kept)
		}
	}
}

func TestWalkShowHiddenAndIgnored(t *testing.T) {
	root := t.TempDir()
	mkfile(t, filepath.Join(root, ".gitignore"), "ignored.txt\n")
	mkfile(t, filepath.Join(root, "ignored.txt"), "x")
	mkfile(t, filepath.Join(root, ".env"), "x")
	mkfile(t, filepath.Join(root, "node_modules", "a.js"), "x")

	node, err := Walk(root, FilterOptions{ShowHidden: true, ShowIgnored: true})
	if err != nil {
		t.Fatal(err)
	}
	names := childNames(node)
	for _, kept := range []string{".env", "ignored.txt", "node_modules", ".gitignore"} {
		if _, ok := names[kept]; !ok {
			t.Errorf("expected %q to be present with toggles on", kept)
		}
	}
}

func TestWalkFileMetadata(t *testing.T) {
	root := t.TempDir()
	mkfile(t, filepath.Join(root, "Notes.MD"), "hello world")

	node, err := Walk(root, FilterOptions{})
	if err != nil {
		t.Fatal(err)
	}
	f := childNames(node)["Notes.MD"]
	if f == nil {
		t.Fatal("missing Notes.MD")
	}
	if f.Type != File {
		t.Errorf("type = %q, want file", f.Type)
	}
	if f.Ext != "md" {
		t.Errorf("ext = %q, want md (lowercased)", f.Ext)
	}
	if f.Size != int64(len("hello world")) {
		t.Errorf("size = %d, want %d", f.Size, len("hello world"))
	}
}

func TestWalkSymlinkNotFollowed(t *testing.T) {
	root := t.TempDir()
	sub := filepath.Join(root, "a")
	if err := os.MkdirAll(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(sub, filepath.Join(sub, "loop")); err != nil {
		t.Skipf("symlinks unsupported: %v", err)
	}

	node, err := Walk(root, FilterOptions{})
	if err != nil {
		t.Fatal(err)
	}
	a := childNames(node)["a"]
	if a == nil {
		t.Fatal("missing dir a")
	}
	loop := childNames(a)["loop"]
	if loop == nil {
		t.Fatal("missing symlink loop")
	}
	if loop.Type != File {
		t.Errorf("symlink should be a leaf, got %q", loop.Type)
	}
}
