import "@testing-library/jest-dom";
import "jest-canvas-mock";
import { toHaveNoViolations } from "jest-axe";

expect.extend(toHaveNoViolations);
