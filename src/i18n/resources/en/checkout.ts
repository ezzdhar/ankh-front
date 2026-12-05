const checkoutTranslations = {
  title: "Checkout",
  delivery: {
    title: "Delivery Address",
    addNew: "Add new address",
    noAddresses: "No saved addresses found. Please add a new address to continue.",
    selectAddressError: "Please select a delivery address",
  },
  notes: {
    title: "Order Notes",
    placeholder: "Any special notes for delivery or your order?",
    label: "Notes",
  },
  payment: {
    title: "Payment Method",
    cod: "Cash on delivery",
    paymob: "Paymob",
    online: "Online Payment",
    fawry: "Fawry",
    noneAvailable: "No payment methods are available right now.",
    payNow: "Pay Now",
  },
  success: {
    orderPlaced: "Order placed successfully!",
    title: "Order Placed Successfully!",
    thankYou:
      "Thank you! Your order has been received and will be processed soon.",
    orderNumberLabel: "Order Number",
    viewOrder: "View Order",
    continueShopping: "Continue Shopping",
  },
  failed: {
    title: "Payment Failed!",
    message:
      "Something went wrong while processing your payment. Please try again.",
    tryAgain: "Try Again",
    backToHome: "Back to Home",
  },
  guest: {
    title: "Delivery details",
    subtitle: "Complete your order without an account. We'll use these details to contact you and deliver your order.",
    name: "Full name",
    namePlaceholder: "Enter your full name",
    email: "Email",
    emailPlaceholder: "example@email.com",
    phone: "Phone number",
    phonePlaceholder: "01012345678",
    city: "City",
    cityPlaceholder: "Select a city",
    address: "Address details",
    addressPlaceholder: "Area, street, building number, floor and apartment",
    postalCode: "Postal code",
    postalCodePlaceholder: "5 digits, e.g. 11511",
    validationError: "Please check your delivery details.",
    errors: {
      name: "Name is required",
      email: "Enter a valid email address",
      phone: "Enter a valid phone number",
      city: "Select a city",
      address: "Address details are required (at least 5 characters)",
      postalCode: "Postal code must be 5 digits",
    },
  },
};

export default checkoutTranslations;
