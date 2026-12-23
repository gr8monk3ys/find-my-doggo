.PHONY: verify

# What CI runs. Needs `npm ci` and a Playwright browser in website/ first.
verify:
	cd website && npm run check
	cd website && npm run test:e2e
