import { motion } from 'framer-motion';
import { STEPS } from './landingData';
import { SectionHeading } from './AboutSection';

export default function StepsSection() {
  return (
    <section id="huong-dan" className="scroll-mt-16 bg-primary-50/60 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Hướng dẫn sử dụng"
          title="Bắt đầu hành trình học tập"
          description="Chỉ với bốn bước đơn giản, bạn có thể bắt đầu học môn Cơ sở dữ liệu."
        />

        <ol className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Đường nối giữa các bước (chỉ hiển thị trên máy tính) */}
          <div className="pointer-events-none absolute left-[12%] right-[12%] top-8 hidden border-t-2 border-dashed border-primary-200 lg:block" />

          {STEPS.map(({ icon: Icon, title, description }, i) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="relative flex flex-col items-center rounded-2xl border border-slate-100 bg-white p-6 pt-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary-900/5"
            >
              <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-600/30">
                <Icon className="h-7 w-7" />
              </span>
              <span className="mt-4 text-xs font-bold uppercase tracking-wider text-primary-600">Bước {i + 1}</span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
