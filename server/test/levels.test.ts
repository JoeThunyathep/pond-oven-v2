import { expect, it } from "vitest";
// @ts-expect-error the game's own file, plain JS
import { DAY_COUNT, dayDef } from "../../js/content.js";
import { LEVEL_PIZZAS } from "../src/scores";
it("knows the game's levels", () => expect(LEVEL_PIZZAS).toEqual(Array.from({ length: DAY_COUNT }, (_, i) => dayDef(i + 1).orders)));
it("keeps the numbers of book 1 for pages that know only its 20 levels", () => expect(LEVEL_PIZZAS.slice(0, 20)).toEqual([2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 4, 4, 4, 4, 4, 5, 3]));
