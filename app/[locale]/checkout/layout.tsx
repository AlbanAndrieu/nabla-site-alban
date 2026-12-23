import type { ReactNode } from "react";

/**
 * Matches legacy public/checkout.html head: arf and checkout styles.
 * site-content-page.css is omitted: its selectors target body.site-content-page,
 * a class the Next.js body never carries (0 % CSS coverage, roadmap A7).
 * (root layout did not include these, so the card looked unstyled).
 */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
	return (
		<>
			<link rel="stylesheet" href="/arf.css" />
			<link rel="stylesheet" href="/checkout.css" />
			{children}
		</>
	);
}
