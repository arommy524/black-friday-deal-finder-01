# DealCheck — Black Friday deals, checked by hand

A static Black Friday deal finder. Eighteen real deals, each checked by hand
on Friday 27 November 2026 at its store or in a deals source that names the
store, with the product, store, store link, sale price, usual price, the time
its price was checked, and an honest verdict on whether it is really a deal.

## Run it

Serve `app/` with any static server and open `index.html`:

```sh
cd app && python3 -m http.server 8000
```

No build step, no network requests: every deal lives in `app/deals.js` and
every file the site loads is under `app/`.

## How a deal is checked

- The price comes from the store's own Black Friday release, the maker's own
  Black Friday page, or a named deals tracker (9to5Toys, Yahoo Shopping, CNN
  Underscored, GeekyGoo). The source and the check time are printed on every
  card.
- The discount is always computed from the two prices shown.
- The verdict is our own call: REAL DEAL is a deep cut off a corroborated
  usual price; GOOD DEAL a solid cut; MODEST a small cut; ROUTINE barely a
  sale. Two deals are marked ROUTINE on purpose — a finder that calls
  everything a great deal is not checking anything.

## Hand in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
to the output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-frontend.ts` (the kit's copy, unchanged).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See LICENSE.
