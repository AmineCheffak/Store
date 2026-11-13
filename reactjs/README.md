# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

# Store

## UI components

This Vite app uses Tailwind CSS v4 and TypeScript support for TSX components.
Reusable shadcn-style components belong in `src/components/ui`; this is the
configured UI alias (`@/components/ui`). Keeping primitives there makes them
easy to reuse and lets the shadcn CLI add or update components consistently.

The hero component demo is available at `/hero-demo`. To initialize shadcn in a
fresh Vite project, run `npx shadcn@latest init` and configure the UI directory
as `src/components/ui` and the stylesheet as `src/index.css`.
