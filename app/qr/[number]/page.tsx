"use client"

import { useEffect } from "react"
import { useParams, useRouter } from "next/navigation"

export default function QRRedirectPage() {
  const params = useParams()
  const router = useRouter()

  useEffect(() => {
    const redirectToCylinder = async () => {
      try {
        const response = await fetch(`/api/qr-codes?available_only=false`)
        const qrCodes = await response.json()

        const qrCode = qrCodes.find((qr: any) => qr.qr_number === Number.parseInt(params.number as string))

        if (qrCode) {
          // Find the cylinder associated with this QR code
          const cylindersResponse = await fetch("/api/cylinders")
          const cylinders = await cylindersResponse.json()

          const cylinder = cylinders.find((c: any) => c.current_qr_assignment?.qr_code?.qr_number === qrCode.qr_number)

          if (cylinder) {
            router.replace(`/cylinder/${cylinder.id}`)
          } else {
            router.replace("/?error=qr_not_assigned")
          }
        } else {
          router.replace("/?error=qr_not_found")
        }
      } catch (error) {
        console.error("Error redirecting QR code:", error)
        router.replace("/?error=qr_error")
      }
    }

    if (params.number) {
      redirectToCylinder()
    }
  }, [params.number, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
    </div>
  )
}
