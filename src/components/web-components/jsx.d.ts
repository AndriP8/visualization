import type { DetailedHTMLProps, HTMLAttributes } from "react";

type CustomElementProps = DetailedHTMLProps<
	HTMLAttributes<HTMLElement>,
	HTMLElement
>;

declare module "react" {
	namespace JSX {
		interface IntrinsicElements {
			"lifecycle-probe": CustomElementProps;
			"shadow-probe": CustomElementProps;
			"demo-slot-card": CustomElementProps;
			"attribute-probe": CustomElementProps;
			"styling-probe": CustomElementProps;
			"event-probe": CustomElementProps;
		}
	}
}
