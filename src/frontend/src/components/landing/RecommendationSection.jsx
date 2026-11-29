import { motion } from 'framer-motion';
import { ArrowRightIcon, ArrowDownIcon } from '@heroicons/react/24/outline';
import { RECOMMEND_STEPS, TERMS } from './landingData';
import { SectionHeading } from './AboutSection';

export default function RecommendationSection() {
  return (
    <section id="co-che-de-xuat" className="scroll-mt-16 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Phương pháp"
          title="Cơ chế đề xuất nội dung học tập"
          description="Hệ thống sử dụng phương pháp lọc theo nội dung (Content-Based Filtering): so sánh đặc điểm của bài học với hồ sơ học tập của bạn để sắp xếp thứ tự nội dung nên xem."
        />

        {/* Quy trình 4 bước */}
        <div className="mt-12 flex flex-col items-stretch gap-3 lg:flex-row lg:gap-2">
          {RECOMMEND_STEPS.map((step, i) => (
            <div key={step.badge} className="flex flex-1 flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="flex-1 rounded-2xl border border-slate-100 bg-gradient-to-b from-white to-primary-50/40 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-900/5"
              >
                <span className="inline-flex rounded-full bg-primary-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  {step.badge}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </motion.div>

              {i < RECOMMEND_STEPS.length - 1 && (
                <>
                  <ArrowDownIcon className="mx-auto h-5 w-5 shrink-0 text-primary-400 lg:hidden" />
                  <ArrowRightIcon className="hidden h-5 w-5 shrink-0 text-primary-400 lg:block" />
                </>
              )}
            </div>
          ))}
        </div>

        {/* Giải thích thuật ngữ */}
        <div className="mt-12 rounded-2xl border border-primary-100 bg-primary-50/50 p-6 sm:p-8">
          <h3 className="text-lg font-bold text-slate-900">Giải thích các thuật ngữ</h3>
          <dl className="mt-4 grid gap-4 md:grid-cols-3">
            {TERMS.map(({ term, meaning }) => (
              <div key={term} className="rounded-xl bg-white p-4 shadow-sm">
                <dt className="text-sm font-bold text-primary-700">{term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-600">{meaning}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm leading-relaxed text-slate-600">
            Lưu ý: kết quả đề xuất chỉ mang tính tham khảo, được tính toán từ dữ liệu bài học và hồ sơ học tập hiện có.
            Người học vẫn là người quyết định nội dung mình sẽ học.
          </p>
        </div>
      </div>
    </section>
  );
}
