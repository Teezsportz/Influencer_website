import { z } from "zod";

const Stat = z.object({
  value: z.string().describe("The headline number, short: e.g. '₦1.2trn', '63%', '#2'. Max 12 characters."),
  label: z.string().describe("What the number means. Max 70 characters."),
  source: z.string().describe("Source name and year, e.g. 'NBS, 2025'. Max 40 characters."),
});

const Observation = z.object({
  point: z.string().describe("One observation, bold-free plain text. Max 160 characters."),
  evidence: z.enum(["Fact", "Signal", "Hypothesis"]),
});

const Section = z.object({
  key: z.enum(["category", "competition", "consumer", "culture"]),
  headline: z.string().describe("The one-line story of this C. Max 90 characters."),
  keyStats: z.array(Stat).describe("Exactly 3 or 4 of the strongest sourced numbers from this C."),
  observations: z.array(Observation).describe("4 or 5 of the most important observations."),
  implications: z.array(z.string()).describe("3 or 4 'so what for the brand' points. Max 130 characters each."),
});

export const DeckSchema = z.object({
  title: z.string().describe("Deck title, e.g. '<Brand>: 4C Strategy Research'. Max 60 characters."),
  subtitle: z.string().describe("Category and market, e.g. 'Instant noodles · Nigeria'. Max 70 characters."),
  executiveSummary: z.array(z.string()).describe("4 or 5 bullets telling the whole story. Max 150 characters each."),
  sections: z.array(Section).describe("One entry for each C that has research, in order category, competition, consumer, culture."),
  competitors: z
    .array(
      z.object({
        brand: z.string(),
        positioning: z.string().describe("Max 70 characters."),
        proposition: z.string().describe("Max 70 characters."),
        recentActivity: z.string().describe("Max 80 characters."),
      }),
    )
    .describe("Up to 6 competitors from the Competition research. Empty if none."),
  personas: z
    .array(
      z.object({
        name: z.string().describe("Short vivid persona name. Max 30 characters."),
        snapshot: z.string().describe("Max 120 characters."),
        needs: z.string().describe("Max 110 characters."),
        barriers: z.string().describe("Max 110 characters."),
        mediaDiet: z.string().describe("Max 90 characters."),
      }),
    )
    .describe("2 or 3 personas from the Consumer research. Empty if none."),
  moments: z
    .array(
      z.object({
        moment: z.string().describe("Max 40 characters."),
        when: z.string().describe("Max 25 characters."),
        why: z.string().describe("Max 100 characters."),
      }),
    )
    .describe("Up to 6 cultural moments from the Culture research. Empty if none."),
  insights: z
    .array(
      z.object({
        name: z.string().describe("Short insight name. Max 50 characters."),
        humanTruth: z.string().describe("Max 160 characters."),
        tension: z.string().describe("Max 160 characters."),
        insight: z.string().describe("First-person consumer voice, no surrounding quote marks. Max 170 characters."),
        opportunity: z.string().describe("Max 160 characters."),
        builtOn: z.string().describe("Which 4C findings support it. Max 140 characters."),
      }),
    )
    .describe("3 to 5 insights, strongest first, taken from the Insights research. Empty if no insight research."),
  soWhat: z.object({
    leadInsight: z.string().describe("The insight to lead with and why. Max 180 characters."),
    direction: z.string().describe("The strategic direction it points to. Max 200 characters."),
    activation: z.array(z.string()).describe("3 to 5 activation implications. Max 120 characters each."),
  }),
  dataGaps: z.array(z.string()).describe("3 to 6 key data gaps and next steps. Max 120 characters each."),
});

export type Deck = z.infer<typeof DeckSchema>;
