import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "MUVE | Smart Strength Training, Connected",
  description:
    "Smart equipment that tracks every lift, rep, and set. Explore MUVE’s Smart Workout Sensor, Smart Dumbbells and Smart Gym Tracking.",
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
      <body id="top">{children}</body>
    </html>
  )
}
