# JetBrains tooling

*Status: pending — to be completed when the tool session is logged.*

The rules require at least one JetBrains tool: a JetBrains IDE (IntelliJ IDEA, PyCharm,
WebStorm, Rider, DataGrip …), JetBrains Air, or AI Coding Agent Junie.

What was tried, with the outcome:

| attempt | result |
| --- | --- |
| `brew install --cask jetbrains-air` → /Applications/Air.app 262.834.70 | installed, launched; sits at "Choose Your Region" |
| `npm i -g @jetbrains/junie` → 26.9.7 | installed, runs; needs a JetBrains account or a BYOK key |
| Junie sign-in via GitHub OAuth | JetBrains login page answered "The user has denied your application access." (three attempts, including form.requestSubmit) |
| Junie with the TokenHub key as an OpenAI-compatible provider | rejected: the model list is fixed, TokenHub's model id is not in it |

Next: sign in to Air / Junie with another account (Google, Apple or JetBrains), or install a
free JetBrains IDE (PyCharm Community) — then this file will say exactly which tool was used
and what it did (e.g. "PyCharm 2026.x: ran `node --test`, inspected `engine.js`, ...").
