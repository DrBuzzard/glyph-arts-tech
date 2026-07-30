/* Tailwind Play CDN config — shared across every page.
   Loaded AFTER the CDN script so `tailwind` already exists. Edit design
   tokens (colors, spacing, fonts) here once and every page updates. */
tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            "colors": {
                "surface-container": "#eeeeee",
                "on-background": "#1b1b1b",
                "surface-bright": "#f9f9f9",
                "surface-variant": "#e2e2e2",
                "on-error-container": "#93000a",
                "secondary-fixed": "#ffdbd0",
                "error": "#ba1a1a",
                "outline-variant": "#cfc4c5",
                "on-primary-fixed-variant": "#474747",
                "surface-container-low": "#f3f3f3",
                "inverse-surface": "#303030",
                "on-secondary-fixed-variant": "#852400",
                "surface-container-lowest": "#ffffff",
                "inverse-primary": "#c6c6c6",
                "on-secondary-container": "#fffbff",
                "on-surface": "#1b1b1b",
                "secondary-container": "#d43f00",
                "surface-container-highest": "#e2e2e2",
                "error-container": "#ffdad6",
                "surface": "#f9f9f9",
                "on-error": "#ffffff",
                "tertiary-container": "#1b1b1b",
                "secondary": "#aa3000",
                "primary-container": "#1b1b1b",
                "surface-dim": "#dadada",
                "tertiary": "#000000",
                "tertiary-fixed": "#e2e2e2",
                "on-tertiary-fixed-variant": "#474747",
                "on-primary": "#ffffff",
                "on-tertiary-container": "#848484",
                "primary-fixed-dim": "#c6c6c6",
                "on-tertiary-fixed": "#1b1b1b",
                "inverse-on-surface": "#f1f1f1",
                "primary": "#000000",
                "on-secondary": "#ffffff",
                "primary-fixed": "#e2e2e2",
                "surface-tint": "#5e5e5e",
                "secondary-fixed-dim": "#ffb59e",
                "on-secondary-fixed": "#3a0b00",
                "on-primary-container": "#848484",
                "background": "#f9f9f9",
                "on-primary-fixed": "#1b1b1b",
                "surface-container-high": "#e8e8e8",
                "on-surface-variant": "#4c4546",
                "on-tertiary": "#ffffff",
                "outline": "#7e7576",
                "tertiary-fixed-dim": "#c6c6c6"
            },
            "spacing": {
                "md": "16px",
                "xl": "48px",
                "lg": "24px",
                "base": "4px",
                "sm": "8px",
                "gutter": "16px",
                "xs": "4px",
                "margin": "24px"
            },
            "fontFamily": {
                "code": ["JetBrains Mono"],
                "body-md": ["Geist"],
                "headline-md": ["Fraunces", "serif"],
                "label-md": ["JetBrains Mono"],
                "body-lg": ["Geist"],
                "headline-lg": ["Fraunces", "serif"],
                "headline-lg-mobile": ["Fraunces", "serif"],
                "label-sm": ["JetBrains Mono"]
            },
            "fontSize": {
                "code": ["14px", {"lineHeight": "1.4", "fontWeight": "400"}],
                "body-md": ["16px", {"lineHeight": "1.5", "fontWeight": "400"}],
                "headline-md": ["24px", {"lineHeight": "1.2", "fontWeight": "700"}],
                "label-md": ["14px", {"lineHeight": "1", "fontWeight": "500"}],
                "body-lg": ["18px", {"lineHeight": "1.6", "fontWeight": "400"}],
                "headline-lg": ["32px", {"lineHeight": "1.1", "letterSpacing": "-0.02em", "fontWeight": "700"}],
                "headline-lg-mobile": ["24px", {"lineHeight": "1.1", "fontWeight": "700"}],
                "label-sm": ["12px", {"lineHeight": "1", "fontWeight": "500"}]
            }
        }
    }
}
