
## The look

It comes from [Compose Material](https://ahmadnathanfirdaus.github.io/compose-typescript/material/), which has the components of Material Design. `src/theme.ts` holds its values. The page [Try a theme](https://ahmadnathanfirdaus.github.io/compose-typescript/material/theme) shows what can be changed, and gives you the code.

Material Design is made for the font Roboto, which few devices other than Android have. It comes from the package [`@fontsource-variable/roboto`](https://www.npmjs.com/package/@fontsource-variable/roboto), under the SIL Open Font License, and your own site sends it. `src/theme.ts` imports the file with the letters of western languages, in every weight. The package has files for more of them.
