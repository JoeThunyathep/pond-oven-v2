import { expect, it } from "vitest";
// @ts-expect-error the game's own file, plain JS
import { DAY_COUNT, dayDef } from "../../js/content.js";
import { LEVEL_PIZZAS } from "../src/scores";
it("knows the game's levels", () => expect(LEVEL_PIZZAS).toEqual(Array.from({ length: DAY_COUNT }, (_, i) => dayDef(i + 1).orders)));
