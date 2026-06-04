// ABOUTME: Embeds the built frontend (web/dist) so the Go binary can serve the UI standalone.
// ABOUTME: Populated by `vite build`; before a build it contains only a placeholder.
package web

import "embed"

//go:embed all:dist
var DistFS embed.FS
