import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Camera, Globe, Headphones } from 'lucide-react';
import logoSikatImg from '../assets/images/logo-sikat-ormawa.png';

export default function Footer() {
  return (
    <footer
      id="footer-info"
      className="bg-[#f0f4ff] border-t border-[#c4c6d1]/70 text-[#43474f] mt-auto"
    >
      <div className="max-w-[1280px] mx-auto px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src={logoSikatImg}
                alt="Logo SIKAT ORMAWA UISI"
                className="h-10 w-auto object-contain mix-blend-multiply"
              />
              <span className="font-heading font-bold text-[#002552] text-[17px] tracking-tight">
                SIKAT ORMAWA UISI
              </span>
            </div>
            <p className="text-[13px] leading-[20px] text-[#43474f]">
              Platform digital terpadu pusat informasi, pendaftaran, dan verifikasi kegiatan
              organisasi mahasiswa Universitas Internasional Semen Indonesia (UISI).
            </p>
            <div className="space-y-2 text-[12px] text-[#43474f]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#005faf] shrink-0 mt-0.5" />
                <span>
                  Kompleks PT Semen Indonesia (Persero) Tbk, Jl. Veteran, Kb. Dalem, Sidomoro,
                  Kec. Kebomas, Kabupaten Gresik, Jawa Timur 61122
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#005faf] shrink-0" />
                <span>+62 (31) 3985482 / Kemahasiswaan UISI</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#005faf] shrink-0" />
                <span>ormawa@uisi.ac.id</span>
              </div>
            </div>
          </div>

          {/* Navigasi Cepat */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-heading font-bold text-[#002552] text-[14px]">Navigasi Cepat</h4>
            <ul className="space-y-2.5 text-[13px]">
              <li>
                <Link to="/" className="hover:text-[#005faf] transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/jelajahi" className="hover:text-[#005faf] transition-colors">
                  Kegiatan Terbaru
                </Link>
              </li>
              <li>
                <Link to="/kalender" className="hover:text-[#005faf] transition-colors">
                  Kalender Ormawa
                </Link>
              </li>
              <li>
                <Link to="/jelajahi" className="hover:text-[#005faf] transition-colors">
                  Panduan Organisasi
                </Link>
              </li>
              <li>
                <Link to="/kegiatan/workshop-uiux-sprint" className="hover:text-[#005faf] transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Organisasi Mahasiswa */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-heading font-bold text-[#002552] text-[14px]">
              Organisasi Mahasiswa
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li>Badan Eksekutif Mahasiswa (BEM)</li>
              <li>Dewan Perwakilan Mahasiswa (DPM)</li>
              <li>Himpunan Mahasiswa Jurusan (HMJ)</li>
              <li>Unit Kegiatan Mahasiswa (UKM)</li>
              <li>Komunitas Resmi UISI</li>
            </ul>
          </div>

          {/* Hubungi & Media Sosial */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-heading font-bold text-[#002552] text-[14px]">
              Hubungi &amp; Media Sosial
            </h4>
            <p className="text-[13px] leading-[20px]">
              Ikuti kanal resmi kemahasiswaan untuk informasi pendanaan, persetujuan proposal, dan
              sertifikasi SKK.
            </p>
            <ul className="space-y-2 text-[13px] pt-1">
              <li className="flex items-center gap-2 text-[#005faf] font-medium">
                <Camera className="w-4 h-4 shrink-0" />
                <span>@ormawauisi</span>
              </li>
              <li className="flex items-center gap-2 text-[#005faf] font-medium">
                <Globe className="w-4 h-4 shrink-0" />
                <span>ormawa@uisi.ac.id</span>
              </li>
              <li className="flex items-center gap-2 text-[#005faf] font-medium">
                <Headphones className="w-4 h-4 shrink-0" />
                <span>Layanan Aspirasi Mahasiswa</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-6 border-t border-[#c4c6d1]/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#747780]">
          <p>© 2025 SIKAT ORMAWA UISI. Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-6">
            <a href="#kebijakan" className="hover:text-[#002552] transition-colors">
              Kebijakan Privasi
            </a>
            <a href="#syarat" className="hover:text-[#002552] transition-colors">
              Syarat &amp; Ketentuan
            </a>
            <a href="#bantuan" className="hover:text-[#002552] transition-colors">
              Bantuan Teknis
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
