import vinext from "vinext/server/fetch-handler";
import { retiredAdventResponse } from "../lib/advent-offline.mjs";

export default {
  ...vinext,
  fetch(...args: Parameters<typeof vinext.fetch>) {
    return retiredAdventResponse(args[0]) ?? vinext.fetch(...args);
  },
};
