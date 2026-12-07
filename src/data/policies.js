const PHONES = '01922427586 or 01742787757'
const PHONES_BN = '01922427586 বা 01742787757'

export const POLICY_POINTS = [
  {
    title: { en: 'Inspect the product in front of the rider', bn: 'পণ্য দেখে নেওয়ার সুবিধা' },
    body: {
      en: 'Open and check the shoes or watch in front of the delivery rider before you hand over any money. Cash on Delivery means you pay only after you have seen the product.',
      bn: 'টাকা দেওয়ার আগে ডেলিভারি রাইডারের সামনে জুতা বা ঘড়ি খুলে দেখে নিন। ক্যাশ অন ডেলিভারিতে পণ্য দেখার পরই কেবল টাকা দিতে হয়।',
    },
  },
  {
    title: { en: 'Instant return at the doorstep', bn: 'পছন্দ না হলে তাৎক্ষণিক রিটার্ন' },
    body: {
      en: 'If you do not like the product when it arrives, return it to the rider immediately. An instant doorstep return has no processing fee.',
      bn: 'পণ্য পৌঁছে পছন্দ না হলে সাথে সাথে রাইডারের কাছে ফিরিয়ে দিতে পারবেন। ডেলিভারির সময় এই তাৎক্ষণিক রিটার্নে কোনো প্রসেসিং ফি লাগে না।',
    },
  },
  {
    title: { en: 'Return after delivery', bn: 'ডেলিভারির পর রিটার্ন' },
    body: {
      en: 'After delivery, an intact and unused item can still be returned. A 5% processing fee plus the return delivery charge applies.',
      bn: 'ডেলিভারির পরও অব্যবহৃত ও অক্ষত পণ্য ফেরত দেওয়া যায়। এ ক্ষেত্রে ৫% প্রসেসিং ফি এবং রিটার্ন ডেলিভারি চার্জ প্রযোজ্য।',
    },
  },
  {
    title: { en: 'Exchange within 3 days', bn: '৩ দিনের মধ্যে এক্সচেঞ্জ' },
    body: {
      en: 'An intact and unused item can be exchanged within 3 days of delivery. A 5% processing fee and the delivery charge apply. If the exchange is needed because of our mistake, that processing fee and delivery charge are free.',
      bn: 'অক্ষত ও অব্যবহৃত পণ্য ডেলিভারির ৩ দিনের মধ্যে এক্সচেঞ্জ করা যায়। ৫% প্রসেসিং ফি ও ডেলিভারি চার্জ প্রযোজ্য। আমাদের ভুলের কারণে এক্সচেঞ্জ হলে প্রসেসিং ফি ও ডেলিভারি চার্জ ফ্রি।',
    },
  },
  {
    title: { en: 'Unused condition, box, and tags', bn: 'অব্যবহৃত অবস্থা, বক্স ও ট্যাগ' },
    body: {
      en: 'The product must be unused and unworn, and it must come back with the original box, tags, and invoice.',
      bn: 'পণ্য অব্যবহৃত ও না-পরা হতে হবে, এবং আসল বক্স, ট্যাগ ও ইনভয়েসসহ ফেরত দিতে হবে।',
    },
  },
  {
    title: { en: 'Unboxing video for transit claims', bn: 'ট্রানজিট দাবির জন্য আনবক্সিং ভিডিও' },
    body: {
      en: 'Please record a short unboxing video when the parcel arrives. We use that video as evidence if something is damaged or missing in transit.',
      bn: 'পার্সেল পেয়ে একটি ছোট আনবক্সিং ভিডিও ধরে রাখুন। পথে কিছু নষ্ট বা না থাকলে এই ভিডিওকে প্রমাণ হিসেবে নেওয়া হয়।',
    },
  },
  {
    title: { en: 'Pay the exact invoice amount', bn: 'ইনভয়েসের ঠিক তত টাকা ক্যাশ অন ডেলিভারি' },
    body: {
      en: 'Pay the rider the exact Cash on Delivery total printed on your invoice. Pace & Pulse collects payment only as Cash on Delivery.',
      bn: 'ইনভয়েসে লেখা ক্যাশ অন ডেলিভারির পুরো টাকা রাইডারকে দিন। পেস অ্যান্ড পালস শুধু ক্যাশ অন ডেলিভারিতে টাকা নেয়।',
    },
  },
  {
    title: { en: 'Call or WhatsApp support', bn: 'হটলাইন বা হোয়াটসঅ্যাপ সাপোর্ট' },
    body: {
      en: `For a return, exchange, or delivery question, call or WhatsApp ${PHONES}, or message us on Messenger at m.me/paceandpulsebd.`,
      bn: `রিটার্ন, এক্সচেঞ্জ বা ডেলিভারি নিয়ে কথা বলতে ${PHONES_BN} নম্বরে কল বা হোয়াটসঅ্যাপ করুন, অথবা m.me/paceandpulsebd ঠিকানায় মেসেঞ্জারে মেসেজ দিন।`,
    },
  },
]

const privacyPoints = [
  {
    title: { en: 'What we keep', bn: 'আমরা যা রাখি' },
    body: {
      en: 'We store the name, phone number, and delivery address you enter at checkout, plus the products in that Cash on Delivery order, so we can pack and deliver it.',
      bn: 'চেকআউটে দেওয়া নাম, ফোন ও ডেলিভারি ঠিকানা, এবং সেই ক্যাশ অন ডেলিভারি অর্ডারের পণ্য আমরা রাখি, যাতে প্যাক করে পৌঁছে দিতে পারি।',
    },
  },
  {
    title: { en: 'How we use it', bn: 'যে কাজে ব্যবহার হয়' },
    body: {
      en: 'Order details are used to confirm the order, hand it to the courier, and reach you about delivery, return, or exchange. We do not sell your details.',
      bn: 'অর্ডার নিশ্চিত করতে, কুরিয়ারে দিতে, এবং ডেলিভারি, রিটার্ন বা এক্সচেঞ্জ নিয়ে আপনার সাথে যোগাযোগ করতে এই তথ্য ব্যবহার হয়। আমরা আপনার তথ্য বিক্রি করি না।',
    },
  },
  {
    title: { en: 'Payment', bn: 'পেমেন্ট' },
    body: {
      en: 'Payment is Cash on Delivery only. We do not collect card numbers or mobile-wallet credentials.',
      bn: 'পেমেন্ট শুধু ক্যাশ অন ডেলিভারি। কার্ড নম্বর বা মোবাইল ওয়ালেটের তথ্য আমরা নিই না।',
    },
  },
  {
    title: { en: 'Contact', bn: 'যোগাযোগ' },
    body: {
      en: `To ask about your data, call or WhatsApp ${PHONES}, or message us on Messenger at m.me/paceandpulsebd.`,
      bn: `আপনার তথ্য নিয়ে জানতে ${PHONES_BN} নম্বরে কল বা হোয়াটসঅ্যাপ করুন, অথবা m.me/paceandpulsebd ঠিকানায় মেসেঞ্জারে মেসেজ দিন।`,
    },
  },
]

export const POLICIES = [
  {
    slug: 'return-exchange',
    title: { en: 'Return & Exchange Policy', bn: 'রিটার্ন ও এক্সচেঞ্জ নীতিমালা' },
    intro: {
      en: 'These rules cover checking your order at the door, returning it, and exchanging it.',
      bn: 'দরজায় অর্ডার দেখে নেওয়া, ফেরত দেওয়া এবং এক্সচেঞ্জের নিয়ম এখানে।',
    },
    points: POLICY_POINTS,
  },
  {
    slug: 'delivery',
    title: { en: 'Delivery Policy', bn: 'ডেলিভারি নীতিমালা' },
    intro: {
      en: 'Orders leave our Dhaka studio and travel Cash on Delivery across Bangladesh.',
      bn: 'অর্ডার ঢাকার স্টুডিও থেকে সারা বাংলাদেশে ক্যাশ অন ডেলিভারিতে যায়।',
    },
    points: POLICY_POINTS,
  },
  {
    slug: 'terms',
    title: { en: 'Terms & Conditions', bn: 'শর্তাবলী' },
    intro: {
      en: 'Placing an order means you accept these Cash on Delivery terms.',
      bn: 'অর্ডার করলে আপনি এই ক্যাশ অন ডেলিভারি শর্ত মেনে নিচ্ছেন।',
    },
    points: POLICY_POINTS,
  },
  {
    slug: 'privacy',
    title: { en: 'Privacy Policy', bn: 'প্রাইভেসি পলিসি' },
    intro: {
      en: 'This is how Pace & Pulse handles the details you share for a Cash on Delivery order.',
      bn: 'ক্যাশ অন ডেলিভারি অর্ডারে আপনি যে তথ্য দেন, পেস অ্যান্ড পালস তা কীভাবে রাখে।',
    },
    points: privacyPoints,
  },
]

export function policyBySlug(slug) {
  return POLICIES.find((policy) => policy.slug === slug) || null
}
