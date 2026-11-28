/* Tailwind Play CDN config — shared across every page.
   Design tokens follow Hiero's DESIGN.md (micrographic editorial interface):
   one light canvas, high-contrast ink, one accent, one signal colour, hairline
   rules, a system sans for reading and a monospace for identifiers only.
   The legacy Material-style names used in the markup are mapped onto those
   tokens here, so every page updates from this one file. */
tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            "colors": {
                /* canvas and surfaces */
                "background": "#f5f4ef",
                "surface": "#f5f4ef",
                "surface-bright": "#fffefa",
                "surface-container-lowest": "#fffefa",
                "surface-container-low": "#faf9f4",
                "surface-container": "#efeee8",
                "surface-container-high": "#e9e8e2",
                "surface-container-highest": "#e3e6e3",
                "surface-variant": "#e3e6e3",
                "surface-dim": "#e3e6e3",
                "inverse-surface": "#161b1e",
                "inverse-on-surface": "#f5f4ef",
                /* ink */
                "on-background": "#161b1e",
                "on-surface": "#161b1e",
                "on-surface-variant": "#505b61",
                "primary": "#161b1e",
                "on-primary": "#f5f4ef",
                "primary-container": "#161b1e",
                "on-primary-container": "#c5cbcb",
                "primary-fixed": "#e3e6e3",
                "primary-fixed-dim": "#c5cbcb",
                "on-primary-fixed": "#161b1e",
                "on-primary-fixed-variant": "#505b61",
                "inverse-primary": "#c5cbcb",
                "surface-tint": "#505b61",
                /* rules */
                "outline": "#505b61",
                "outline-variant": "#c5cbcb",
                /* accent: emphasis only */
                "secondary": "#c25132",
                "on-secondary": "#fffefa",
                "secondary-container": "#c25132",
                "on-secondary-container": "#fffefa",
                "secondary-fixed": "#f3ddd5",
                "secondary-fixed-dim": "#e0a28f",
                "on-secondary-fixed": "#4a1a0d",
                "on-secondary-fixed-variant": "#8a3a22",
                /* signal: data series, selected state */
                "tertiary": "#176d74",
                "on-tertiary": "#fffefa",
                "tertiary-container": "#176d74",
                "on-tertiary-container": "#fffefa",
                "tertiary-fixed": "#d6e8e9",
                "tertiary-fixed-dim": "#8fbfc3",
                "on-tertiary-fixed": "#0d3d41",
                "on-tertiary-fixed-variant": "#176d74",
                "error": "#9f2d1e",
                "on-error": "#fffefa",
                "error-container": "#f6dcd6",
                "on-error-container": "#6b1a0f"
            },
            "spacing": {
                "base": "4px",
                "xs": "4px",
                "sm": "8px",
                "md": "16px",
                "gutter": "24px",
                "lg": "24px",
                "margin": "24px",
                "xl": "64px"
            },
            "fontFamily": {
                "code": ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
                "label-md": ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
                "label-sm": ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
                "body-md": ["system-ui", "-apple-system", "Segoe UI", "Inter", "Helvetica Neue", "Arial", "sans-serif"],
                "body-lg": ["system-ui", "-apple-system", "Segoe UI", "Inter", "Helvetica Neue", "Arial", "sans-serif"],
                "headline-md": ["system-ui", "-apple-system", "Segoe UI", "Inter", "Helvetica Neue", "Arial", "sans-serif"],
                "headline-lg": ["system-ui", "-apple-system", "Segoe UI", "Inter", "Helvetica Neue", "Arial", "sans-serif"],
                "headline-lg-mobile": ["system-ui", "-apple-system", "Segoe UI", "Inter", "Helvetica Neue", "Arial", "sans-serif"]
            },
            "fontSize": {
                "code": ["13px", {"lineHeight": "1.45", "fontWeight": "400"}],
                "label-sm": ["12px", {"lineHeight": "1.4", "fontWeight": "500", "letterSpacing": "0.04em"}],
                "label-md": ["13px", {"lineHeight": "1.4", "fontWeight": "500", "letterSpacing": "0.02em"}],
                "body-md": ["16px", {"lineHeight": "1.6", "fontWeight": "400"}],
                "body-lg": ["18px", {"lineHeight": "1.6", "fontWeight": "400"}],
                "headline-md": ["28px", {"lineHeight": "1.2", "letterSpacing": "-0.01em", "fontWeight": "600"}],
                "headline-lg": ["44px", {"lineHeight": "1.08", "letterSpacing": "-0.02em", "fontWeight": "600"}],
                "headline-lg-mobile": ["32px", {"lineHeight": "1.1", "letterSpacing": "-0.015em", "fontWeight": "600"}]
            },
            "maxWidth": { "page": "1280px", "reading": "66ch" }
        }
    }
}
