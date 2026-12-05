"use client";

import { useTranslation } from "@/i18n/hooks";
import { MapPin, User, Mail, Phone, AlignLeft, Hash } from "lucide-react";
import * as libphonenumber from "google-libphonenumber";
import { CustomPhoneInput } from "@/components/ui/CustomPhoneInput";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MessageError from "@/components/ui/MessageError";
import { useCities, type City } from "@/hooks/useAddress";
import { cn } from "@/lib/utils";

const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();

/** Details a guest gives at checkout: the same data an account asks for. */
export interface GuestData {
  name: string;
  email: string;
  phone: string;
  city_id: string;
  address_details: string;
  postal_code: string;
}

export type GuestErrors = Partial<Record<keyof GuestData, string>>;

export const emptyGuestData: GuestData = {
  name: "",
  email: "",
  phone: "",
  city_id: "",
  address_details: "",
  postal_code: "",
};

const isValidPhone = (value: string) => {
  try {
    return phoneUtil.isValidNumber(phoneUtil.parse(value));
  } catch {
    return false;
  }
};

/** Same rules as the backend (GuestCheckoutRequest). */
export function validateGuestData(
  data: GuestData,
  t: (key: string) => string,
): GuestErrors {
  const errors: GuestErrors = {};

  if (data.name.trim().length < 2) errors.name = t("guest.errors.name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
    errors.email = t("guest.errors.email");
  if (!data.phone || !isValidPhone(data.phone))
    errors.phone = t("guest.errors.phone");
  if (!data.city_id) errors.city_id = t("guest.errors.city");
  if (data.address_details.trim().length < 5)
    errors.address_details = t("guest.errors.address");
  if (!/^\d{5}$/.test(data.postal_code.trim()))
    errors.postal_code = t("guest.errors.postalCode");

  return errors;
}

function Label({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <label className="text-sm font-semibold text-[#3A0F0E] flex items-center gap-2">
      <Icon className="w-4 h-4" />
      {text} <span className="text-red-500">*</span>
    </label>
  );
}

interface GuestAddressFormProps {
  value: GuestData;
  onChange: (data: GuestData) => void;
  errors?: GuestErrors;
}

export function GuestAddressForm({
  value,
  onChange,
  errors = {},
}: GuestAddressFormProps) {
  const { t, i18n } = useTranslation("checkout");
  const isRTL = i18n.language === "ar";
  const { data: citiesData } = useCities();
  const cities = citiesData?.data ?? [];

  const set = (field: keyof GuestData, val: string) =>
    onChange({ ...value, [field]: val });

  const fieldClass = (hasError?: string) =>
    cn(
      "h-11 border-[#8C8C8C]/50 rounded-[10px] text-sm bg-white/60 px-3 focus-visible:ring-[#3A0F0E] focus-visible:border-[#3A0F0E]",
      hasError && "border-red-500 focus-visible:ring-red-500",
    );

  return (
    <div className="bg-[#FCF7F1]/50 border border-[#3A0F0E]/10 rounded-sm p-6 space-y-5">
      <div className="flex items-center gap-2 text-[#3A0F0E]">
        <MapPin size={20} />
        <h2 className="text-lg font-medium">{t("guest.title")}</h2>
      </div>
      <p className="text-sm text-[#3A0F0E]/60 -mt-2">{t("guest.subtitle")}</p>

      {/* Name */}
      <div className="space-y-1.5">
        <Label icon={User} text={t("guest.name")} />
        <Input
          value={value.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder={t("guest.namePlaceholder")}
          autoComplete="name"
          className={fieldClass(errors.name)}
          dir={isRTL ? "rtl" : "ltr"}
        />
        {errors.name && <MessageError message={errors.name} />}
      </div>

      {/* Email */}
      <div className="space-y-1.5">
        <Label icon={Mail} text={t("guest.email")} />
        <Input
          type="email"
          value={value.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder={t("guest.emailPlaceholder")}
          autoComplete="email"
          className={fieldClass(errors.email)}
          dir="ltr"
        />
        {errors.email && <MessageError message={errors.email} />}
      </div>

      {/* Phone */}
      <div className="space-y-1.5">
        <Label icon={Phone} text={t("guest.phone")} />
        <CustomPhoneInput
          value={value.phone}
          onChange={(phone) => set("phone", phone)}
          placeholder={t("guest.phonePlaceholder")}
          defaultCountryCode="EG"
          allowedCountries={["EG"]}
          dir={isRTL ? "rtl" : "ltr"}
          error={!!errors.phone}
        />
        {errors.phone && <MessageError message={errors.phone} />}
      </div>

      {/* City */}
      <div className="space-y-1.5">
        <Label icon={MapPin} text={t("guest.city")} />
        <Select value={value.city_id} onValueChange={(v) => set("city_id", v)}>
          <SelectTrigger
            className={cn(
              "w-full h-11 border-[#8C8C8C]/50 rounded-[10px] text-sm bg-white/60 focus:ring-[#3A0F0E]",
              isRTL ? "flex-row-reverse" : "",
              errors.city_id && "border-red-500 focus:ring-red-500",
            )}
          >
            <SelectValue placeholder={t("guest.cityPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {cities.map((city: City) => (
              <SelectItem key={city.id} value={city.id.toString()}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.city_id && <MessageError message={errors.city_id} />}
      </div>

      {/* Address details */}
      <div className="space-y-1.5">
        <Label icon={AlignLeft} text={t("guest.address")} />
        <Textarea
          value={value.address_details}
          onChange={(e) => set("address_details", e.target.value)}
          placeholder={t("guest.addressPlaceholder")}
          className={cn(
            "min-h-[90px] border-[#8C8C8C]/50 rounded-[10px] text-sm bg-white/60 resize-none p-3 focus-visible:ring-[#3A0F0E]",
            errors.address_details && "border-red-500 focus-visible:ring-red-500",
          )}
          dir={isRTL ? "rtl" : "ltr"}
        />
        {errors.address_details && (
          <MessageError message={errors.address_details} />
        )}
      </div>

      {/* Postal code */}
      <div className="space-y-1.5">
        <Label icon={Hash} text={t("guest.postalCode")} />
        <Input
          inputMode="numeric"
          maxLength={5}
          value={value.postal_code}
          onChange={(e) =>
            set("postal_code", e.target.value.replace(/\D/g, "").slice(0, 5))
          }
          placeholder={t("guest.postalCodePlaceholder")}
          className={fieldClass(errors.postal_code)}
          dir="ltr"
        />
        {errors.postal_code && <MessageError message={errors.postal_code} />}
      </div>
    </div>
  );
}
