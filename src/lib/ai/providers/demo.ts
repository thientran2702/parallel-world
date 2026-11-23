import { demoWorldContent } from "../../domain/demoWorld";
import { AIError, type AIProvider, type GenerateRequest, type GenerateResult } from "../provider";

/** Used when no API key is configured. Template-based; clearly labelled "demo" everywhere it surfaces. */
export class DemoProvider implements AIProvider {
  readonly name = "demo";
  readonly model = "template-v1";
  readonly mode = "demo" as const;
  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const m = /INPUT_JSON: (\{.*\})/.exec(req.user);
    if (!m) throw new AIError("BAD_REQUEST", "Demo provider could not read the request.", false, 400);
    return { text: JSON.stringify(demoWorldContent(JSON.parse(m[1]))), model: this.model };
  }
}
