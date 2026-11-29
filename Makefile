.PHONY: verify

# What CI runs. Needs `npm ci` and a Playwright browser in website/ first.
verify:
	cd website && npm run check
	cd website && DATABASE_URL=file:./data/e2e.db npm run seed
	cd website && DISABLE_GEOCODING=1 npm run test:e2e
