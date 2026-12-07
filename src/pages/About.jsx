import { Link } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import { CONTACT } from '../lib/contact'
import { usePageTitle } from '../lib/usePageTitle'

const COPY = {
  en: {
    title: 'About Us',
    lead: 'Pace & Pulse is a trusted lifestyle shop in Bangladesh. We bring stylish mid-range shoes, watches, and everyday lifestyle essentials right to your doorstep at an affordable price—with secure packaging, low shipping costs, and 100% Cash on Delivery across Bangladesh.',
    story:
      'We pack each order in Dhaka and send it nationwide. You choose the pair or the watch, we wrap it so it arrives intact, and you pay the courier only after you have opened the box and checked the product.',
    promises: [
      {
        title: 'Curated Mid-Range Shoes, Watches & Lifestyle Essentials',
        body: 'A focused edit of shoes, watches, and daily pieces chosen for fit, finish, and a price that stays within a mid-range budget.',
      },
      {
        title: 'Secure Protective Packaging',
        body: 'Every order is packed to protect the box, the pair, and the watch on the way from our studio to your door.',
      },
      {
        title: 'Low Nationwide Shipping Cost',
        body: 'Delivery stays low inside and outside Dhaka, and it is free once your order reaches the store’s free-delivery amount.',
      },
      {
        title: 'Open-Box Inspection & 100% Cash on Delivery',
        body: 'Open the parcel in front of the rider, check the product, and pay the exact invoice amount in cash. We do not take card or mobile-wallet payment.',
      },
    ],
  },
  bn: {
    title: 'আমাদের সম্পর্কে',
    lead: 'Pace & Pulse বাংলাদেশের একটি বিশ্বস্ত লাইফস্টাইল শপ। সাশ্রয়ী মিড-রেঞ্জ বাজেটে মানসম্মত জুতা, ঘড়ি ও দৈনন্দিন লাইফস্টাইল পণ্য আমরা নিরাপদ প্যাকেজিং, কম ডেলিভারি চার্জ এবং ১০০% ক্যাশ অন ডেলিভারি সুবিধায় সারা বাংলাদেশের প্রতিটি প্রান্তে পৌঁছে দিচ্ছি।',
    story:
      'প্রতিটি অর্ডার আমরা ঢাকা থেকে প্যাক করে সারা দেশে পাঠাই। আপনি জুতা বা ঘড়ি বেছে নেন, আমরা যাতে অক্ষত পৌঁছায় সেভাবে মুড়ে দিই, আর বক্স খুলে পণ্য দেখার পর কুরিয়ারকে টাকা দেন।',
    promises: [
      {
        title: 'বাছাই করা মিড-রেঞ্জ জুতা, ঘড়ি ও লাইফস্টাইল পণ্য',
        body: 'ফিট, ফিনিশ ও সাশ্রয়ী মিড-রেঞ্জ দাম মাথায় রেখে বাছাই করা জুতা, ঘড়ি ও দৈনন্দিন পণ্য।',
      },
      {
        title: 'নিরাপদ সুরক্ষামূলক প্যাকেজিং',
        body: 'স্টুডিও থেকে আপনার দরজা পর্যন্ত বক্স, জুতা ও ঘড়ি যাতে সুরক্ষিত থাকে, সেভাবে প্রতিটি অর্ডার প্যাক করা হয়।',
      },
      {
        title: 'সারা দেশে কম ডেলিভারি চার্জ',
        body: 'ঢাকার ভিতরে ও বাইরে ডেলিভারি চার্জ কম থাকে, আর নির্ধারিত অঙ্কের অর্ডারে ডেলিভারি ফ্রি।',
      },
      {
        title: 'বক্স খুলে দেখে নেওয়া ও ১০০% ক্যাশ অন ডেলিভারি',
        body: 'রাইডারের সামনে পার্সেল খুলে পণ্য দেখে নিন, তারপর ইনভয়েসের ঠিক তত টাকা নগদে দিন। কার্ড বা মোবাইল ওয়ালেটে আমরা টাকা নিই না।',
      },
    ],
  },
}

export default function About() {
  const { lang, t } = useLang()
  const copy = COPY[lang] || COPY.en
  usePageTitle(copy.title)

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <nav className="text-[11px] text-neutral-500">
        <Link to="/" className="hover:text-ink">
          {t('home')}
        </Link>
        <span> &gt; </span>
        <span className="text-ink">{copy.title}</span>
      </nav>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Pace & Pulse</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{copy.title}</h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-neutral-700 md:text-base">{copy.lead}</p>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-neutral-600">{copy.story}</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {copy.promises.map((promise, index) => (
          <section key={promise.title} className="border border-line bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">0{index + 1}</p>
            <h2 className="mt-2 text-base font-semibold tracking-tight">{promise.title}</h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600">{promise.body}</p>
          </section>
        ))}
      </div>
      <section className="mt-8 max-w-3xl border border-line p-4">
        <h2 className="text-sm font-semibold">{t('contactUs')}</h2>
        <p className="mt-2 text-sm leading-7 text-neutral-700">{t('supportNote')}</p>
        <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium underline">
          {t('facebookPage')}
        </a>
      </section>
    </article>
  )
}
