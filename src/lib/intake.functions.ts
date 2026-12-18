import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runIntake } from "./intake/intake.server";
import { LIMITS } from "./workload";

export const parseWorkloadText = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ text: z.string().trim().min(10).max(LIMITS.maxIntakeChars) }).parse(d),
  )
  .handler(async ({ data }) => runIntake(data.text));
