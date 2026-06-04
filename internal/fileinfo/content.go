// ABOUTME: Classifies and reads file contents (text/markdown/image/binary) for the side panel.
// ABOUTME: Text/markdown bodies are returned inline; images/binaries are served via the raw endpoint.
package fileinfo

import (
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"unicode/utf8"
)

const maxTextBytes = 2 << 20 // 2 MiB cap for inline text/markdown

type Content struct {
	Name string `json:"name"`
	Path string `json:"path"`
	Ext  string `json:"ext"`
	Size int64  `json:"size"`
	Mime string `json:"mime"`
	Kind string `json:"kind"` // text | markdown | image | binary
	Text string `json:"text,omitempty"`
}

var markdownExts = map[string]bool{"md": true, "markdown": true, "mdown": true, "mkd": true}

var imageExts = map[string]bool{
	"png": true, "jpg": true, "jpeg": true, "gif": true,
	"svg": true, "webp": true, "bmp": true, "ico": true, "avif": true,
}

// Read classifies the file and, for text/markdown within the size cap, includes its contents.
func Read(path string) (*Content, error) {
	info, err := os.Stat(path)
	if err != nil {
		return nil, err
	}
	e := extOf(info.Name())
	c := &Content{
		Name: info.Name(),
		Path: path,
		Ext:  e,
		Size: info.Size(),
		Mime: mimeType(e),
	}

	if imageExts[e] {
		c.Kind = "image"
		return c, nil
	}

	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	head := make([]byte, 512)
	n, _ := f.Read(head)
	head = head[:n]
	if c.Mime == "" {
		c.Mime = http.DetectContentType(head)
	}

	if !looksTextual(head) || info.Size() > maxTextBytes {
		c.Kind = "binary"
		return c, nil
	}

	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	if !utf8.Valid(data) {
		c.Kind = "binary"
		return c, nil
	}

	c.Text = string(data)
	if markdownExts[e] {
		c.Kind = "markdown"
	} else {
		c.Kind = "text"
	}
	return c, nil
}

// looksTextual treats a head sample as binary if it contains a NUL byte.
func looksTextual(head []byte) bool {
	for _, b := range head {
		if b == 0 {
			return false
		}
	}
	return true
}

func extOf(name string) string {
	return strings.ToLower(strings.TrimPrefix(filepath.Ext(name), "."))
}

func mimeType(e string) string {
	if e == "" {
		return ""
	}
	return mime.TypeByExtension("." + e)
}
