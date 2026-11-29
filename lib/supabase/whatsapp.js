// lib/whatsapp.js

export function normalizePhoneNumber(phone) {
  if (!phone) return null;

  let number = String(phone).replace(/\D/g, "");

  // Remove leading zero from Indian mobile numbers
  if (number.length === 11 && number.startsWith("0")) {
    number = number.slice(1);
  }

  // Add Indian country code
  if (number.length === 10) {
    number = `91${number}`;
  }

  // Validate Indian mobile number
  if (!/^91[6-9]\d{9}$/.test(number)) {
    return null;
  }

  return number;
}

export function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export function formatBillingMonth(billingMonth) {
  if (!billingMonth) return "the selected month";

  const date = new Date(
    `${billingMonth.slice(0, 7)}-01T00:00:00+05:30`
  );

  if (Number.isNaN(date.getTime())) {
    return "the selected month";
  }

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function createWhatsAppLink(phone, message) {
  const number = normalizePhoneNumber(phone);

  if (!number || !message) {
    return null;
  }

  return `https://wa.me/${number}?text=${encodeURIComponent(
    message
  )}`;
}

export function createFeeReminderMessage(
  student,
  billingMonth
) {
  const studentName = student.full_name || "your child";

  const month = formatBillingMonth(billingMonth);

  const totalFee = formatCurrency(student.monthly_fee);

  const paidAmount = formatCurrency(student.total_paid);

  const pendingAmount = formatCurrency(
    student.pending_amount
  );

  return `Dear Parent,

This is a gentle reminder regarding the pending tuition fees of *${studentName}* for *${month}*.

📚 Monthly Fee: ${totalFee}
✅ Amount Paid: ${paidAmount}
💰 Pending Amount: ${pendingAmount}

Kindly clear the remaining fees at your earliest convenience.

If you have already made the payment, please ignore this message.

Thank you for your cooperation.

*Tuition Management*`;
}

export function createFeeReminderLink(
  student,
  billingMonth
) {
  // Do not send reminders for ungenerated or paid fees
  if (
    !student.fee_charge_id ||
    Number(student.pending_amount) <= 0
  ) {
    return null;
  }

  const message = createFeeReminderMessage(
    student,
    billingMonth
  );

  return createWhatsAppLink(
    student.parent_phone,
    message
  );
}