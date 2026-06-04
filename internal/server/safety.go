// ABOUTME: Validates that a requested path stays within the active root directory.
// ABOUTME: Guards the file/raw endpoints against path-traversal outside the visualized tree.
package server

import (
	"fmt"
	"path/filepath"
	"strings"
)

// resolveWithin returns the cleaned absolute target, verified to be the root or inside it.
func resolveWithin(root, target string) (string, error) {
	rootAbs, err := filepath.Abs(root)
	if err != nil {
		return "", err
	}
	targetAbs, err := filepath.Abs(target)
	if err != nil {
		return "", err
	}

	// Canonicalize symlinks where possible so containment can't be bypassed via links.
	if r, err := filepath.EvalSymlinks(rootAbs); err == nil {
		rootAbs = r
	}
	if t, err := filepath.EvalSymlinks(targetAbs); err == nil {
		targetAbs = t
	}

	rel, err := filepath.Rel(rootAbs, targetAbs)
	if err != nil {
		return "", err
	}
	if rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("path %q escapes root %q", target, root)
	}
	return targetAbs, nil
}
