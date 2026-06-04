// ABOUTME: Tests file classification into text/markdown/image/binary and inline text reading.
// ABOUTME: Covers NUL-byte binary detection, markdown by extension, and the size cap.
package fileinfo

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func write(t *testing.T, dir, name string, data []byte) string {
	t.Helper()
	p := filepath.Join(dir, name)
	if err := os.WriteFile(p, data, 0o644); err != nil {
		t.Fatal(err)
	}
	return p
}

func TestReadText(t *testing.T) {
	dir := t.TempDir()
	p := write(t, dir, "hello.txt", []byte("hello world"))
	c, err := Read(p)
	if err != nil {
		t.Fatal(err)
	}
	if c.Kind != "text" {
		t.Errorf("kind = %q, want text", c.Kind)
	}
	if c.Text != "hello world" {
		t.Errorf("text = %q", c.Text)
	}
}

func TestReadMarkdown(t *testing.T) {
	dir := t.TempDir()
	p := write(t, dir, "doc.md", []byte("# Title"))
	c, err := Read(p)
	if err != nil {
		t.Fatal(err)
	}
	if c.Kind != "markdown" {
		t.Errorf("kind = %q, want markdown", c.Kind)
	}
	if c.Text != "# Title" {
		t.Errorf("text = %q", c.Text)
	}
}

func TestReadBinaryByNul(t *testing.T) {
	dir := t.TempDir()
	p := write(t, dir, "blob.dat", []byte{0x00, 0x01, 0x02, 'a', 'b'})
	c, err := Read(p)
	if err != nil {
		t.Fatal(err)
	}
	if c.Kind != "binary" {
		t.Errorf("kind = %q, want binary", c.Kind)
	}
	if c.Text != "" {
		t.Errorf("binary should not include text, got %q", c.Text)
	}
}

func TestReadImage(t *testing.T) {
	dir := t.TempDir()
	p := write(t, dir, "pic.png", []byte("not really a png"))
	c, err := Read(p)
	if err != nil {
		t.Fatal(err)
	}
	if c.Kind != "image" {
		t.Errorf("kind = %q, want image", c.Kind)
	}
}

func TestReadOversizedTextIsBinary(t *testing.T) {
	dir := t.TempDir()
	big := strings.Repeat("a", maxTextBytes+1)
	p := write(t, dir, "big.txt", []byte(big))
	c, err := Read(p)
	if err != nil {
		t.Fatal(err)
	}
	if c.Kind != "binary" {
		t.Errorf("kind = %q, want binary for oversized text", c.Kind)
	}
}
