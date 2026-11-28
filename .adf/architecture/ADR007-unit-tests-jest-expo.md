# ADR007: Add unit tests with jest-expo next to Cypress

- Status: Accepted by Arthur on 2026-11-28.
- Refs: the ADF development agent requires tests for every non-trivial change.

## Context
Today there are only Cypress end-to-end tests (web, needing a live database and a test account). The new rules have a lot of pure logic that is cheaper to test in isolation:
- action detail parsing;
- lot number formatting;
- remaining kg and stock sums shown in the UI;
- default reminder dates;
- permission helpers.

## Decision
- Add `jest-expo` + `jest` as dev dependencies, with an `npm test` script.
- Unit tests cover `src/utils` and the parsers in `src/services`.
- Cypress keeps covering the end-to-end flows per capability.
- Database rules (RLS/RPC) are checked through the Cypress flows plus manual SQL checks recorded in the test results.

## Alternatives
- Cypress only: slower, and misses edge cases.
- Vitest: not the Expo standard for React Native.
