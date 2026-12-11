# The Zero to Offer agent team

Seven lead agents, each backed by specialist agents and skills taken from the most-starred open-source Claude Code collections on GitHub. Open this repository in Claude Code and the agents and skills load automatically.

## How to use them

In Claude Code, inside this folder, ask by role:

```
Use zto-marketing-lead to plan our first 30 days of free marketing in India.
Use zto-product-manager to write a spec for Hindi support.
Use zto-devops to find a free host that keeps our SQLite data.
```

Every lead reads `.agents/product-marketing.md` first, so keep that file current. Leads write plans, drafts and code; **ND approves anything that spends money, posts publicly or contacts people.**

## Roster

| Role | Lead agent | Specialist agents | Main skills |
|---|---|---|---|
| Marketing | `zto-marketing-lead` | content-marketer, landing-page-copywriter, growth-loops | marketing-plan, launch, seo-audit, ai-seo, schema, programmatic-seo, content-strategy, copywriting, copy-editing, social, video, community-marketing, influencer-marketing, ads, ad-creative, referrals, lead-magnets, free-tools, directory-submissions, analytics, conversion-tracking, ab-testing, marketing-ideas, marketing-psychology, competitors, product-marketing |
| Product manager | `zto-product-manager` | product-manager, business-analyst, ux-researcher | product-manager-toolkit, product-discovery, experiment-designer, product-analytics, roadmap-communicator, pricing, paywalls, onboarding, customer-research |
| UX/UI designer | `zto-ux-ui-designer` | ui-designer, ux-researcher, ux-microcopy-reviewer, accessibility-tester | frontend-design, design-system-patterns, visual-design-foundations, interaction-design, responsive-design, accessibility-compliance, cro, signup |
| Full-stack developer | `zto-fullstack-developer` | fullstack-developer, frontend-developer, backend-developer, code-reviewer, qa-expert | (uses the codebase docs) |
| DevOps | `zto-devops` | devops-engineer, deployment-engineer, sre-engineer, security-engineer, security-auditor | github-actions-templates, deployment-pipeline-design, secrets-management |
| Sales | `zto-sales-lead` | sales-engineer, customer-success-manager | sales-enablement, cold-email, prospecting, revops, customer-success, churn-prevention |
| Admin | `zto-admin` | project-manager, technical-writer, legal-advisor, gdpr-ccpa-compliance | emails |

## Where they came from

All copied unchanged (apart from removing test folders) from these repositories on 2026-12-11. Star counts are from each repository's GitHub page at the time of checking.

| Source | Stars | License | What we took |
|---|---|---|---|
| [anthropics/skills](https://github.com/anthropics/skills) | ~198k | Apache-2.0 (per skill) | `frontend-design` |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | ~64k | MIT | 39 marketing and sales skills |
| [wshobson/agents](https://github.com/wshobson/agents) | ~42k | MIT | 5 UI-design skills, 3 CI/CD skills |
| [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) | ~29k | MIT | 5 product skills, customer-success |
| [VoltAgent/awesome-claude-code-subagents](https://github.com/VoltAgent/awesome-claude-code-subagents) | ~27k | MIT | 25 specialist agents |

License texts are in `.claude/third-party/`. The seven `zto-*` lead agents and `.agents/product-marketing.md` were written for this project.

To update a skill later, re-copy it from its source repository and check the diff.
