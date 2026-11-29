import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CircleStackIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { learningApi } from '../../api/learningApi';
import { SAMPLE_TOPICS } from './landingData';
import { SectionHeading } from './AboutSection';

const MAX_TOPICS_SHOWN = 8;

export default function TopicsSection({ user }) {
  // Mặc định hiển thị dữ liệu minh họa; nếu đã đăng nhập sẽ thay bằng dữ liệu thật từ API.
  const [topics, setTopics] = useState(SAMPLE_TOPICS);
  const [isRealData, setIsRealData] = useState(false);

  useEffect(() => {
    if (!user) {
      setTopics(SAMPLE_TOPICS);
      setIsRealData(false);
      return undefined;
    }

    let cancelled = false;
    learningApi
      .getTopics()
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setTopics(data);
          setIsRealData(true);
        }
      })
      .catch(() => {
        // Không lấy được dữ liệu thật → giữ nguyên nội dung minh họa
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const shown = topics.slice(0, MAX_TOPICS_SHOWN);

  return (
    <section id="chu-de" className="scroll-mt-16 bg-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Chủ đề học tập"
          title="Khám phá nội dung học tập"
          description="Nội dung môn Cơ sở dữ liệu được tổ chức theo chủ đề và do quản trị viên cập nhật thường xuyên."
        />

        <div className="mx-auto mt-6 flex max-w-2xl items-start gap-2 rounded-xl border border-primary-100 bg-primary-50/70 px-4 py-3 text-sm text-primary-900">
          <InformationCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
          <p>
            {isRealData
              ? 'Danh sách dưới đây được lấy trực tiếp từ hệ thống.'
              : 'Đây là các chủ đề minh họa, không phải danh sách cố định. Danh sách thực tế sẽ hiển thị sau khi bạn đăng nhập.'}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((topic, i) => (
            <motion.article
              key={topic.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.35, delay: (i % 4) * 0.07 }}
              className="group flex flex-col rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-900/5"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-600 group-hover:text-white">
                  <CircleStackIcon className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold text-slate-400">Chủ đề {i + 1}</span>
              </div>
              <h3 className="mt-4 text-base font-bold leading-snug text-slate-900">{topic.name}</h3>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                {topic.description || 'Nội dung đang được cập nhật.'}
              </p>
              {isRealData && typeof topic.total_items === 'number' && (
                <p className="mt-3 text-xs font-medium text-primary-700">{topic.total_items} nội dung học tập</p>
              )}
            </motion.article>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            to={user ? '/topics' : '/register'}
            className="inline-flex items-center justify-center rounded-xl border border-primary-200 bg-white px-6 py-3 text-sm font-semibold text-primary-700 transition-all hover:-translate-y-0.5 hover:bg-primary-50 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            {user ? 'Xem tất cả chủ đề' : 'Đăng ký để xem toàn bộ nội dung'}
          </Link>
        </div>
      </div>
    </section>
  );
}
