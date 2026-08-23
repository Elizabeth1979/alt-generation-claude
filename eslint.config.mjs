import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const accessibilityRules = {
      "jsx-a11y/alt-text": [
        "error",
        {
          elements: ["img", "object", "area", "input[type='image']"],
          img: ["Image"],
          object: ["Object"],
          area: ["Area"],
          "input[type='image']": ["InputImage"],
        },
      ],
      "jsx-a11y/heading-has-content": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-proptypes": "error",
      "jsx-a11y/aria-unsupported-elements": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/interactive-supports-focus": "error",
      "jsx-a11y/anchor-is-valid": [
        "error",
        {
          components: ["Link"],
          specialLink: ["hrefLeft", "hrefRight"],
          aspects: ["invalidHref", "preferButton"],
        },
      ],
      "jsx-a11y/aria-role": ["error", { ignoreNonDOM: true }],
      "jsx-a11y/media-has-caption": [
        "error",
        { audio: ["Audio"], video: ["Video"], track: ["Track"] },
      ],
      "jsx-a11y/label-has-associated-control": [
        "error",
        {
          labelComponents: ["CustomLabel", "Label"],
          labelAttributes: ["htmlFor", "inputLabel", "for"],
          controlComponents: [
            "CustomInput",
            "Input",
            "Textarea",
            "Select",
            "input",
            "select",
            "textarea",
            "button",
            "Radio",
            "Checkbox",
          ],
          assert: "either",
          depth: 3,
        },
      ],
      "jsx-a11y/no-autofocus": ["error", { ignoreNonDOM: true }],
      "jsx-a11y/mouse-events-have-key-events": "error",
      "jsx-a11y/no-noninteractive-tabindex": [
        "error",
        { tags: [], roles: ["tabpanel"], allowExpressionValues: true },
      ],
      "jsx-a11y/role-has-required-aria-props": "error",
      "jsx-a11y/role-supports-aria-props": "error",
  "jsx-a11y/no-redundant-roles": "error",
  "jsx-a11y/tabindex-no-positive": "error",
};

export default defineConfig([
  ...nextVitals.map((config) =>
    config.name === "next"
      ? {
          ...config,
          rules: { ...config.rules, ...accessibilityRules },
        }
      : config
  ),
  globalIgnores([".next/**", "node_modules/**", "coverage/**"]),
]);