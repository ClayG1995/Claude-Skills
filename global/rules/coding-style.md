# Coding Style

## Core Principles
- **Immutability**: Create new objects, never mutate existing ones
- **Small files**: 200-400 lines typical, 800 max. High cohesion, low coupling.
- **Small functions**: <50 lines. No deep nesting (>4 levels).
- **Error handling**: Always catch and handle errors with descriptive messages
- **Input validation**: Validate at system boundaries (user input, external APIs)
- **No hardcoded values**: Use constants or config
- **No leftover debug output**: Clean up print/console.log before committing
