// ABOUTME: Tests path-containment validation for the file/raw endpoints.
// ABOUTME: Ensures paths inside the root resolve and traversal outside is rejected.
package server

import (
	"os"
	"path/filepath"
	"testing"
)

func TestResolveWithinAllowsInside(t *testing.T) {
	root := t.TempDir()
	inside := filepath.Join(root, "a", "b.txt")
	if err := os.MkdirAll(filepath.Dir(inside), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(inside, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}

	got, err := resolveWithin(root, inside)
	if err != nil {
		t.Fatalf("inside path rejected: %v", err)
	}
	if got == "" {
		t.Fatal("expected resolved path")
	}
}

func TestResolveWithinRejectsTraversal(t *testing.T) {
	root := t.TempDir()
	outside := filepath.Join(root, "..", "escape.txt")
	if _, err := resolveWithin(root, outside); err == nil {
		t.Fatal("expected traversal outside root to be rejected")
	}
}

func TestResolveWithinAllowsRootItself(t *testing.T) {
	root := t.TempDir()
	if _, err := resolveWithin(root, root); err != nil {
		t.Fatalf("root itself rejected: %v", err)
	}
}
