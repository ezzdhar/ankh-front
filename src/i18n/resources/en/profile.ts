const profile = {
  title: "Update your personal information",
  email: {
    label: "Email",
    placeholder: "Enter your email",
  },
  fullName: {
    label: "Full Name",
    placeholder: "Enter your full name",
  },
  userName: {
    label: "User Name",
    placeholder: "Enter your username",
  },
  phone: {
    label: "Phone Number",
    placeholder: "Enter your phone number",
  },
  submit: "Update Information",
  cancel: "Cancel",
  success: "Profile updated successfully!",
  validation: {
    fullNameRequired: "Full Name is required",
    emailRequired: "Email is required",
    emailInvalid: "Invalid email address",
    phoneRequired: "Phone number is required",
  },
  changePassword: {
    question: "Do you want to change your password?",
    link: "Change password now",
  },
  deleteAccount: {
    button: "Delete account",
    hint: "Deleting your account is permanent and cannot be undone.",
    title: "Are you sure you want to delete your account?",
    description:
      "Your account will be permanently deleted and cannot be recovered. All of the following will be deleted:",
    items: {
      orders: "All your orders and purchase history",
      addresses: "Your saved shipping addresses",
      favorites: "Your wishlist and shopping cart",
      reviews: "Your product reviews",
    },
    cancel: "Cancel",
    confirm: "Yes, delete my account",
    success: "Your account has been deleted",
  },
};

export default profile;
