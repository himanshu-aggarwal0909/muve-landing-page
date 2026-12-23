import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "MUVE | Smart fitness. Made personal.",
  description:
    "Smart equipment and one app to plan, train and track your progress. Explore the MUVE Smart Workout Sensor, Smart Dumbbells and Smart Gym Tracking.",
  alternates: { canonical: "https://muve.onehealthbalance.com/" },
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/launch/typography.css" />
      </head>
      <body id="top">
        {children}
      </body>
    </html>
  )
}
