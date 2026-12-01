'use client'

import Script from 'next/script'
import { siteConfig } from '@/lib/site'

/** The floating Buy Me a Coffee button. The footer link is the no-script route. */
export function BmcWidget() {
  return (
    <Script
      id="bmc-widget"
      src="https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js"
      strategy="lazyOnload"
      data-name="BMC-Widget"
      data-cfasync="false"
      data-id={siteConfig.buyMeACoffeeId}
      data-description="Support me on Buy me a coffee!"
      data-message=""
      data-color="#5F7FFF"
      data-position="Right"
      data-x_margin="18"
      data-y_margin="18"
      onLoad={() => {
        // The widget builds itself on DOMContentLoaded, which has already fired by now.
        window.dispatchEvent(new Event('DOMContentLoaded'))
      }}
    />
  )
}
