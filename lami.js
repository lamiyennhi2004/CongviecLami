/* LAMI - phần dùng chung cho trang chủ và 9 bước (bước 05 gồm 2 công cụ)
   - danh sách bước, file đầu vào, file kết quả (tên dữ liệu)
   - cài đặt (localStorage 'lami-settings'), tên file tùy chỉnh ('lami-names'), tiến độ ('lami-done-YYYY-MM')
   - thư mục dữ liệu chung (IndexedDB 'lami-du-lieu-chung', khóa 'dir')
   - đổi tên file tải về sang tiếng Việt có dấu: lamiTen(tenGoc)
   - menu bên trái + dải "cần làm trước" trên đầu mỗi công cụ */
(function () {
  'use strict';
  var STAGES = [
    { id: 'A', c: '#FFC93C', d: '#7A4E00', name: 'Gộp dữ liệu sàn', note: 'Làm đầu tiên mỗi tháng: gom file thô của Shopee và TikTok thành file tổng hợp.' },
    { id: 'B', c: '#FF8A73', d: '#8F2412', name: 'Dò soát và đối chiếu đơn', note: 'Dùng file tổng hợp ở giai đoạn 1 cùng file MISA (Bảng kê, Bán hàng, Chi tiết doanh thu).' },
    { id: 'R', c: '#3DDBA8', d: '#0A5C41', name: 'Tiền rút và phí', note: 'Đối chiếu tiền rút, hạch toán phí và bồi thường sàn trả, Shopee và TikTok.' },
    { id: 'C', c: '#B9A6FF', d: '#3E23A8', name: 'Báo cáo và tính thưởng', note: 'Chạy khi số liệu đơn sàn đã dò soát xong.' },
    { id: 'D', c: '#7FCBFF', d: '#0B4F8C', name: 'Kế toán', note: 'Độc lập với dữ liệu sàn, làm lúc nào cũng được.' }
  ];
  var STEPS = [
    { n: '01', stage: 'A', ic: '🧺', file: '01-gop-du-lieu-san.html', title: 'Gộp dữ liệu sàn', sub: 'Tiền về ví, doanh thu và phí Shopee, TikTok', needs: [], shared: true,
      inputs: [['Thư mục “Tiền về ví shopee”', 'Các file my_balance_transaction_report của từng shop, chia theo thư mục tháng'],
        ['Thư mục “doanh thu và phí shopee”', 'File Income của Shopee, có sheet Doanh thu và Adjustment'],
        ['Thư mục “doanh thu và phí tiktok”', 'File income TikTok, có sheet Order details hoặc Chi tiết đơn hàng']] },
    { n: '02', stage: 'A', ic: '🧾', file: '02-gop-bao-cao-don.html', title: 'Gộp báo cáo đơn Shopee và TikTok', sub: 'Báo cáo đơn tổng hợp để tra tên shop', needs: [], shared: false,
      inputs: [['BaoCao_Shopee_YYYY-MM.xlsx', 'Tên có chữ “shopee”, 2 ký tự cuối là tháng; sheet Shopee_Orders'],
        ['T07_TIKTOK_<tên shop>.xlsx', 'Tên có chữ “tiktok”; có chữ “trả hàng”, “hoàn tiền”, “refund” hoặc “return” là file đơn trả']] },
    { n: '03', stage: 'B', ic: '🔍', file: '03-do-soat-don-san.html', title: 'Dò soát đơn sàn', sub: 'Cập nhật Tổng hợp đơn và DOANH THU', needs: ['01', '02'], shared: true,
      inputs: [['Tong_hop_don.xlsx', 'Bắt buộc; có sheet Kênh sàn và Bồi thường'],
        ['Bang_ke_hoa_don.xlsx / Ban_hang.xlsx', 'Cần ít nhất 1 trong 2, xuất từ MISA'],
        ['Chi_tiet_doanh_thu.xlsx', 'Chi tiết doanh thu - lợi nhuận, xuất từ MISA'],
        ['Báo cáo Shopee tổng hợp', 'Kết quả bước 02'],
        ['Tong_hop_don_hang_TIKTOK.xlsx', 'Có sheet “Tất cả đơn hàng”'],
        ['DOANH_THU_CHI_TIET_DON_SAN.xlsx', 'Có sheet TỔNG HỢP; không có thì bỏ qua phần DOANH THU'],
        ['Tiền về ví, doanh thu và chi phí Shopee / TikTok', 'Kết quả bước 01 (trong thư mục ket_qua)']],
      note: 'Bước này nhận file theo nội dung, tên file không bắt buộc.' },
    { n: '04', stage: 'B', ic: '⚖️', file: '04-doi-chieu-shopee-eshop.html', title: 'Đối chiếu Shopee và eShop', sub: 'Đơn hàng và Adjustment', needs: ['02', '03'], shared: true,
      inputs: [['BaoCao_Shopee_YYYY-MM.xlsx', 'Sheet Shopee_Orders của tháng cần đối chiếu'],
        ['Báo cáo Shopee tổng hợp', 'Tên có “Shopee tổng hợp” (bước 02)'],
        ['Income....xlsx', 'File Income Shopee, trong các thư mục tháng'],
        ['Chi_tiet_don_hang_theo_kenh.xlsx', 'Xuất từ eShop'],
        ['Tổng hợp đơn', 'Tên có “tổng hợp đơn” (bước 03)'],
        ['Phan_loai_kho.xlsx', 'Tuỳ chọn; không có thì lấy từ Báo cáo Shopee tổng hợp']] },
    { n: '05', stage: 'R', ic: '💸', file: '05-tien-rut-va-boi-thuong.html', title: 'Tiền rút và hạch toán phí', sub: 'Tiền rút, phí từng sàn, bồi thường sàn trả', needs: ['02'], shared: true,
      note: 'Đọc file Income, báo cáo ví Shopee và income TikTok trong thư mục sàn (cùng thư mục với bước 01).',
      inputs: [['File tổng hợp lần trước', 'Kết quả “Tổng hợp Shopee đến tháng …” và “Tổng hợp TikTok đến tháng …” của chính bước này (giữ số liệu các tháng cũ)'],
        ['..._YYYYMMDD_YYYYMMDD_<SHOP>.xlsx', 'File Income đã phát hành của từng shop Shopee'],
        ['my_balance_transaction_report', 'Báo cáo ví Shopee (sheet Transaction Report)'],
        ['T07_TIKTOK_<tên shop>.xlsx', 'Income TikTok có sheet Lịch sử rút tiền'],
        ['Bảng kê hóa đơn TikTok', 'Tuỳ chọn: file theo dõi thuế nhà thầu TikTok (cột Tên gian hàng, Ngày, Tổng thanh toán), để trong thư mục tháng của “doanh thu và phí tiktok”. Có file này thì sheet Đối chiếu phí hóa đơn TikTok tự điền số hóa đơn'],
        ['BaoCao_Shopee_YYYY-MM.xlsx', 'Tuỳ chọn: lấy SKU cho sheet Đơn trả hàng (Chạy cả tháng tự lấy tháng đó và 3 tháng trước)'],
        ['Bán hàng (MISA eShop)', 'Tuỳ chọn: nhận phiếu bồi thường đã xuất để so với tiền sàn trả']] },
    { n: '06', stage: 'C', ic: '🏆', file: '06-tinh-thuong-kho.html', title: 'Tính thưởng kho', sub: 'Thưởng bộ phận kho theo tháng', needs: ['02'], shared: true,
      inputs: [['Bảng kê hóa đơn', 'Tên có “bảng kê”. Xuất từ MISA lọc theo NGÀY ĐƠN (không theo ngày hóa đơn)'], ['Chi tiết doanh thu - lợi nhuận', 'Tên có “chi tiết”'],
        ['Báo cáo Shopee tổng hợp', 'Tên có “shopee”, ưu tiên file có “tổng hợp” (bước 02)']] },
    { n: '07', stage: 'C', ic: '📊', file: '07-bao-cao-doanh-thu.html', title: 'Báo cáo doanh thu', sub: 'Doanh thu và doanh số nhân viên', needs: [], shared: false,
      inputs: [['SR.xlsx', 'Showroom: Bảng kê hóa đơn, xuất lọc theo NGÀY ĐƠN'], ['VP.xlsx', 'Văn phòng: file Chi tiết doanh thu theo hóa đơn và mặt hàng'], ['TRADE.xlsx, SAN.xlsx', 'Tên có chữ TRADE hoặc SAN đứng riêng (SR, VP cũng vậy)'],
        ['Báo cáo tháng trước', 'BAO_CAO_THANG_TRUOC hoặc báo cáo doanh thu tháng gần nhất (giữ đúng mẫu)'], ['LOGO....png', 'Tuỳ chọn']] },
    { n: '08', stage: 'D', ic: '🏷️', file: '08-gia-nhap-gan-nhat.html', title: 'Cập nhật giá nhập gần nhất', sub: 'Giá nhập và giá combo', needs: [], shared: false,
      inputs: [['Giá nhập tháng XX.xlsx', 'Bảng giá tháng trước (kết quả bước này tháng trước); số trong tên là tháng'],
        ['So_chi_tiet_mua_hang.xlsx', 'Sổ chi tiết mua hàng'], ['So_chi_tiet_ban_hang.xlsx', 'Sổ chi tiết bán hàng']] },
    { n: '09', stage: 'D', ic: '🏦', file: '09-doi-chieu-ngan-hang.html', title: 'Đối chiếu ngân hàng', sub: 'Phiếu AMIS và số dư sao kê', needs: [], shared: false,
      inputs: [['884_1.xls, 192_1.xls...', 'Sao kê ngân hàng, tên là số tài khoản'],
        ['So_tien_gui_ngan_hang_tong_hop.xlsx', 'Sổ tiền gửi AMIS'], ['So_tien_gui_ngan_hang_da_co.xlsx', 'Phiếu đã có trên AMIS'],
        ['Danh_sach_nha_cung_cap.xlsx', 'Tuỳ chọn'], ['phieu_chi_tien_gui.xls, mau_phieu_chuyen_tien_noi_bo.xls', 'Mẫu nhập AMIS, tuỳ chọn']] }
  ];
  /* Tên file kết quả: tên gốc của công cụ -> tên tải về. {1}, {2} là phần lấy từ tên gốc (tháng, năm, số tài khoản...).
     keep: chữ phải còn trong tên để bước sau (hoặc chính bước đó) vẫn nhận ra file. */
  var NAMES = [
    { id: 'r01a', step: '01', re: /^tien[ _]ve[ _]vi[ _]shopee\.xlsx$/i, to: 'Tiền về ví Shopee', ex: 'tien ve vi shopee.xlsx' },
    { id: 'r01b', step: '01', re: /^doanh[ _]thu[ _]va[ _]chi[ _]phi[ _]shopee\.xlsx$/i, to: 'Doanh thu và chi phí Shopee', ex: 'doanh thu va chi phi shopee.xlsx' },
    { id: 'r01c', step: '01', re: /^doanh[ _]thu[ _]va[ _]chi[ _]phi[ _]tiktok\.xlsx$/i, to: 'Doanh thu và chi phí TikTok', ex: 'doanh thu va chi phi tiktok.xlsx' },
    { id: 'r02', step: '02', re: /^Tong_hop_Shopee_TikTok\.xlsx$/i, to: 'Báo cáo Shopee tổng hợp kèm TikTok', ex: 'Tong_hop_Shopee_TikTok.xlsx',
      keep: { c: /shopeetonghop/, msg: 'cần giữ cụm “Shopee tổng hợp” để bước 04 nhận ra' } },
    { id: 'r03a', step: '03', re: /^Tong_hop_don_DA_CAP_NHAT\.xlsx$/i, to: 'Tổng hợp đơn đã cập nhật', ex: 'Tong_hop_don_DA_CAP_NHAT.xlsx',
      keep: { c: /tonghopdon/, msg: 'cần giữ cụm “Tổng hợp đơn” để bước 04 nhận ra' } },
    { id: 'r03b', step: '03', re: /^DOANH_THU_CHI_TIET_DON_SAN_DA_CAP_NHAT\.xlsx$/i, to: 'Doanh thu chi tiết đơn sàn đã cập nhật', ex: 'DOANH_THU_CHI_TIET_DON_SAN_DA_CAP_NHAT.xlsx' },
    { id: 'r03c', step: '03', re: /^BAO_CAO_DO_SOAT\.xlsx$/i, to: 'Báo cáo dò soát', ex: 'BAO_CAO_DO_SOAT.xlsx' },
    { id: 'r05a', step: '04', re: /^K[EẾ]T_QU[AẢ]_[ĐD][OỐ]I_CHI[EẾ]U_SHOPEE_V[OỚ]I_ESHOP(.*)\.xlsx$/i, to: 'Kết quả đối chiếu Shopee với eShop{1}', ex: 'KẾT_QUẢ_ĐỐI_CHIẾU_SHOPEE_VỚI_ESHOP_2026-11.xlsx',
      keep: { c: /^ketquadoichieu/, msg: 'cần bắt đầu bằng “Kết quả đối chiếu” để lần sau bước 04 bỏ qua file kết quả cũ' } },
    { id: 'r05b', step: '04', re: /^K[EẾ]T_QU[AẢ]_[ĐD][OỐ]I_CHI[EẾ]U_ESHOP_V[OỚ]I_SHOPEE(.*)\.xlsx$/i, to: 'Kết quả đối chiếu eShop với Shopee{1}', ex: 'KẾT_QUẢ_ĐỐI_CHIẾU_ESHOP_VỚI_SHOPEE_2026-11.xlsx',
      keep: { c: /^ketquadoichieu/, msg: 'cần bắt đầu bằng “Kết quả đối chiếu” để lần sau bước 04 bỏ qua file kết quả cũ' } },
    { id: 'r05c', step: '04', re: /^Doi_chieu_Adjustment_va_eShop(.*)\.xlsx$/i, to: 'Đối chiếu Adjustment và eShop{1}', ex: 'Doi_chieu_Adjustment_va_eShop_T11-2026.xlsx',
      keep: { c: /^doichieuadjustmentvaeshop/, msg: 'cần bắt đầu bằng “Đối chiếu Adjustment và eShop” để lần sau bước 04 bỏ qua file kết quả cũ' } },
    { id: 'r06a', per: 1, step: '05', re: /^tong_hop_shopee_den_thang_(\d+)_(\d+)\.xlsx$/i, to: 'Tổng hợp Shopee đến tháng {1}-{2}', ex: 'tong_hop_shopee_den_thang_11_2026.xlsx' },
    { id: 'r06d', per: 1, step: '05', re: /^tong_hop_tiktok_den_thang_(\d+)_(\d+)\.xlsx$/i, to: 'Tổng hợp TikTok đến tháng {1}-{2}', ex: 'tong_hop_tiktok_den_thang_11_2026.xlsx' },
    { id: 'r06b', per: 1, step: '05', re: /^phi_giao_khong_thanh_cong_khong_xuat_hoa_don_den_thang_(\d+)_(\d+)\.xlsx$/i, to: 'Phí giao không thành công không xuất hóa đơn đến tháng {1}-{2}', ex: 'phi_giao_khong_thanh_cong_khong_xuat_hoa_don_den_thang_11_2026.xlsx' },
    { id: 'r06c', per: 1, step: '05', re: /^doanh_thu_can_rut_thang_(\d+)_(\d+)\.xlsx$/i, to: 'Doanh thu cần rút tháng {1}-{2}', ex: 'doanh_thu_can_rut_thang_11_2026.xlsx' },
    { id: 'r07', per: 1, step: '06', re: /^TINH_THUONG_KHO_(.+)\.xlsx$/i, to: 'Tính thưởng kho {1}', ex: 'TINH_THUONG_KHO_11_2026.xlsx',
      keep: { s: /^tinh ?thuong/, msg: 'cần bắt đầu bằng “Tính thưởng” để bước 06 không đọc nhầm file kết quả' } },
    { id: 'r08a', per: 1, step: '07', re: /^BAO_CAO_DOANH_THU_NGUYEN_VU_T(\d+)_(\d+)\.xlsx$/i, to: 'Báo cáo doanh thu Nguyễn Vũ T{1} {2}', ex: 'BAO_CAO_DOANH_THU_NGUYEN_VU_T11_2026.xlsx',
      keep: { s: /bao cao doanh thu.*t\d{2}[ _]+\d{4}/, msg: 'cần có “Báo cáo doanh thu” và “T{1} {2}” để tháng sau bước 07 lấy làm mẫu' } },
    { id: 'r08b', per: 1, step: '07', re: /^DU_LIEU_DA_XU_LY_T(\d+)_(\d+)\.xlsx$/i, to: 'Dữ liệu đã xử lý T{1} {2}', ex: 'DU_LIEU_DA_XU_LY_T11_2026.xlsx',
      keep: { s: /^du lieu da xu ly/, msg: 'cần bắt đầu bằng “Dữ liệu đã xử lý” để bước 07 không đọc nhầm' } },
    { id: 'r09', per: 1, step: '08', re: /^gia_nhap_thang_(\d+)\.xlsx$/i, to: 'Giá nhập tháng {1}', ex: 'gia_nhap_thang_12.xlsx' },
    { id: 'r10a', step: '09', re: /^1_Phieu_chi_nhap_AMIS\.xlsx$/i, to: '1. Phiếu chi nhập AMIS', ex: '1_Phieu_chi_nhap_AMIS.xlsx',
      keep: { s: /^1\W*phieu chi nhap/, msg: 'cần bắt đầu bằng “1. Phiếu chi nhập” để lần sau bước 09 bỏ qua file kết quả' } },
    { id: 'r10b', step: '09', re: /^2_Chuyen_tien_noi_bo_nhap_AMIS\.xlsx$/i, to: '2. Chuyển tiền nội bộ nhập AMIS', ex: '2_Chuyen_tien_noi_bo_nhap_AMIS.xlsx',
      keep: { s: /^2\W*chuyen tien noi bo nhap/, msg: 'cần bắt đầu bằng “2. Chuyển tiền nội bộ nhập” để lần sau bước 09 bỏ qua file kết quả' } },
    { id: 'r10c', step: '09', re: /^3_Bao_cao_doi_chieu\.xlsx$/i, to: '3. Báo cáo đối chiếu', ex: '3_Bao_cao_doi_chieu.xlsx',
      keep: { s: /^3\W*bao cao doi chieu/, msg: 'cần bắt đầu bằng “3. Báo cáo đối chiếu” để lần sau bước 09 bỏ qua file kết quả' } },
    { id: 'r10d', step: '09', re: /^4_Sao_ke_(.+)_to_mau\.xlsx$/i, to: '4. Sao kê {1} tô màu', ex: '4_Sao_ke_884_to_mau.xlsx',
      keep: { s: /^4\W*sao ke/, msg: 'cần bắt đầu bằng “4. Sao kê” để lần sau bước 09 bỏ qua file kết quả' } },
    { id: 'r10f', step: '09', re: /^5_The_tin_dung\.xlsx$/i, to: '5. Thẻ tín dụng', ex: '5_The_tin_dung.xlsx',
      keep: { s: /^5\W*the tin dung/, msg: 'cần bắt đầu bằng “5. Thẻ tín dụng” để lần sau bước 09 bỏ qua file kết quả' } },
    { id: 'r10e', step: '09', re: /^doi-chieu-ngan-hang-(.+)\.xlsx$/i, to: 'Đối chiếu ngân hàng {1}', ex: 'doi-chieu-ngan-hang-884.xlsx' }
  ];
  STEPS.sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  /* Dữ liệu đầu vào dùng chung: lưu 1 chỗ, nhiều bước dùng.
     where: chỗ lưu trong thư mục chung; root: bước 03 chỉ đọc file nằm ngay thư mục chính (và KET_QUA) */
  var INPUTS = [
    { use: { '01': 'Gộp doanh thu và phí Shopee', '04': 'Đối chiếu Adjustment', '05': 'Tiền rút: doanh thu, phí, bồi thường theo shop' }, id: 'inc', name: 'File Income Shopee', ex: 'Income.đã phát hành..._20261101_20261130_NVU_SHOPEE_1.xlsx', where: 'doanh thu và phí shopee/Tháng 11/', steps: ['01', '04', '05'],
      test: function (c, p) { return /doanhthuvaphishopee/.test(p) || (/income/.test(c) && !/tiktok/.test(c)); } },
    { use: { '01': 'Gộp tiền về ví', '05': 'Tiền rút: số tiền rút và phí rút' }, id: 'vi', name: 'Báo cáo ví Shopee', ex: 'my_balance_transaction_report....xlsx', where: 'Tiền về ví shopee/Tháng 11/', steps: ['01', '05'],
      test: function (c, p) { return /balancetransaction/.test(c) || /tienvevishopee\//.test(p); } },
    { use: { '01': 'Gộp doanh thu và phí TikTok', '05': 'Tiền rút TikTok, bồi thường TikTok' }, id: 'tti', name: 'File income TikTok', ex: 'T11_TIKTOK_<tên shop>.xlsx', where: 'doanh thu và phí tiktok/Tháng 11/', steps: ['01', '05'],
      test: function (c, p) { return /doanhthuvaphitiktok\//.test(p); } },
    { use: { '03': 'Danh sách hóa đơn, mã đơn sàn, doanh thu (khoảng quanh tháng)', '05': 'Tiền rút: nhận phiếu bồi thường qua cột Ghi chú', '06': 'Hóa đơn trong tháng để tính thưởng kho' }, id: 'bk', name: 'Bảng kê hóa đơn (MISA)', ex: 'Bang_ke_hoa_don.xlsx', where: '', root: true, steps: ['03', '05', '06'],
      test: function (c) { return /bangke/.test(c); } },
    { use: { '03': 'Mã đơn sàn theo số hóa đơn', '05': 'Phiếu bán hàng bồi thường (số CT, số tiền, ĐH trong diễn giải)' }, id: 'bh', name: 'Bán hàng (MISA eShop)', ex: 'Ban_hang.xlsx', where: '', root: true, steps: ['03', '05'],
      test: function (c) { return /banhang/.test(c) && !/sochitiet|tonghop/.test(c); } },
    { use: { '03': 'Giá vốn, lợi nhuận từng đơn', '06': 'Doanh thu, lợi nhuận để tính thưởng' }, id: 'ct', name: 'Chi tiết doanh thu - lợi nhuận', ex: 'Chi_tiet_doanh_thu.xlsx', where: '', root: true, steps: ['03', '06'],
      test: function (c) { return /chitietdoanhthu/.test(c) && !/donsan|dacapnhat/.test(c); } },
    { use: { '03': 'Cập nhật Kênh sàn, Bồi thường, Trả hàng', '04': 'Đọc bản ĐÃ CẬP NHẬT của bước 03 (sheet Trả hàng, Bồi thường)' }, id: 'th', name: 'Tổng hợp đơn', ex: 'Tong_hop_don.xlsx', where: '', root: true, steps: ['03', '04'], note: 'Bước 03 cập nhật thành “Tổng hợp đơn đã cập nhật” trong KET_QUA',
      test: function (c) { return /tonghopdon/.test(c) && !/tonghopdonhang/.test(c); } },
    { id: 'dt', name: 'DOANH THU CHI TIẾT ĐƠN SÀN', ex: 'DOANH_THU_CHI_TIET_DON_SAN.xlsx', where: '', root: true, steps: ['03'],
      test: function (c) { return /doanhthuchitietdonsan/.test(c); } },
    { use: { '02': 'Gộp báo cáo đơn', '04': 'Đơn hàng của tháng cần đối chiếu' }, id: 'bcm', name: 'Báo cáo đơn Shopee theo tháng', ex: 'BaoCao_Shopee_2026-11.xlsx', where: 'Báo cáo đơn sàn/', steps: ['02', '04'],
      test: function (c, p, raw) { return /^baocaoshopee/.test(c) && /\d{4}-\d{2}/.test(raw); } },
    { use: { '03': 'Tra tên shop, trạng thái đơn TikTok' }, id: 'ttd', name: 'Đơn hàng TikTok', ex: 'Tong_hop_don_hang_TIKTOK.xlsx', where: '', root: true, steps: ['03'],
      test: function (c) { return /tiktok/.test(c) && /donhang/.test(c); } },
    { use: { '03': 'Tra tên shop theo mã đơn', '04': 'Phân loại kho, tra đơn', '06': 'Đơn Shopee để tính thưởng kho' }, id: 'bct', name: 'Báo cáo Shopee tổng hợp', ex: 'Báo cáo Shopee tổng hợp kèm TikTok.xlsx', where: '', root: true, steps: ['03', '04', '06'], from: '02',
      test: function (c) { return /shopeetonghop/.test(c); } },
    { id: 'ctk', name: 'Chi tiết đơn hàng theo kênh', ex: 'Chi_tiet_don_hang_theo_kenh.xlsx', where: '', steps: ['04'],
      test: function (c) { return /chitietdonhangtheokenh/.test(c); } }
  ];
  var byN = {}; STEPS.forEach(function (s) { byN[s.n] = s; });
  STEPS.forEach(function (s) { s.usedBy = STEPS.filter(function (o) { return o.needs.indexOf(s.n) >= 0; }).map(function (o) { return o.n; }); s.outputs = NAMES.filter(function (r) { return r.step === s.n; }); });

  /* File kết quả dùng lại làm nguồn tháng sau: quy tắc tên -> bước nhận, ô file nhận */
  var CARRY = {
    r03a: { step: '03', sel: '#inFiles', what: 'Tổng hợp đơn' },
    r03b: { step: '03', sel: '#inFiles', what: 'DOANH THU CHI TIẾT ĐƠN SÀN' },
    r06a: { step: '05', part: 'a', sel: '#pickBase', what: 'file ký ức Shopee' },
    r06d: { step: '05', part: 'a', sel: '#pickBase', what: 'file ký ức TikTok' },
    r08a: { step: '07', sel: '#f-tmpl', what: 'báo cáo tháng trước' },
    r09: { step: '08', sel: '#fMaster', what: 'bảng giá nhập tháng trước' }
  };

  /* ---------- lưu trên máy ---------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var DEF = { vnNames: true, theme: 'auto', month: '', autoCarry: true };
  function settings() { var s = lsGet('lami-settings', {}), o = {}; for (var k in DEF) o[k] = (s && s[k] !== undefined) ? s[k] : DEF[k]; return o; }
  function setSetting(k, v) { var s = settings(); s[k] = v; lsSet('lami-settings', s); applyTheme(); }
  function workMonth() { var m = settings().month; if (/^\d{4}-\d{2}$/.test(m)) return m; var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  /* tháng dữ liệu = tháng trước tháng làm việc (đầu tháng 12 làm số liệu tháng 11) */
  function dataMonth() { var p = workMonth().split('-'), y = +p[0], m = +p[1] - 1; if (m < 1) { m = 12; y--; } return { y: y, m: m }; }
  function doneMap() { return lsGet('lami-done-' + workMonth(), {}); }
  function setDone(n, v) { var d = doneMap(); if (v) d[n] = 1; else delete d[n]; lsSet('lami-done-' + workMonth(), d); }
  function overrides() { return lsGet('lami-names', {}); }
  function setOverride(id, t) { var o = overrides(); if (t) o[id] = t; else delete o[id]; lsSet('lami-names', o); }
  function applyTheme() { var t = settings().theme; if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }

  /* ---------- tên file có dấu ---------- */
  function strip(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
  function cleanPart(x) { return String(x || '').replace(/(\d)_(\d)/g, '$1-$2').replace(/_/g, ' '); }
  function build(rule, tpl, m) {
    var out = String(tpl).replace(/\{(\d)\}/g, function (_, i) { return cleanPart(m[+i]); });
    out = out.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    return (out || 'ket qua').normalize('NFC') + '.xlsx';
  }
  function keepOk(rule, fileName) {
    if (!rule.keep) return true;
    var base = strip(fileName.replace(/\.xlsx?$/i, ''));
    if (rule.keep.c) return rule.keep.c.test(base.replace(/[^a-z0-9]/g, ''));
    return rule.keep.s.test(base.replace(/[^a-z0-9]+/g, ' ').trim());
  }
  function ruleFor(name) { name = String(name || '').normalize('NFC'); for (var i = 0; i < NAMES.length; i++) { var m = NAMES[i].re.exec(name); if (m) return { r: NAMES[i], m: m }; } return null; }
  function lamiTen(name) {
    if (!settings().vnNames) return name;
    var f = ruleFor(name); if (!f) return name;
    var o = overrides()[f.r.id], out = o ? build(f.r, o, f.m) : null;
    if (!out || !keepOk(f.r, out)) out = build(f.r, f.r.to, f.m);
    return out;
  }
  function preview(rule, tpl) { var m = rule.re.exec(rule.ex) || []; return build(rule, tpl || rule.to, m); }
  window.lamiTen = lamiTen;
  /* file kết quả có khớp quy tắc này không (tên gốc hoặc tên có dấu, kể cả tên đã sửa) */
  function outMatch(rule, fileName) {
    var nm = String(fileName).normalize('NFC');
    if (rule.re.test(nm)) return true;
    var c = strip(nm.replace(/\.xlsx?$/i, '')).replace(/[^a-z0-9]/g, '');
    return [overrides()[rule.id], rule.to].some(function (t) {
      if (!t) return false;
      var head = strip(String(t).split('{')[0]).replace(/[^a-z0-9]/g, '');
      return head.length >= 4 && (t.indexOf('{') >= 0 ? c.indexOf(head) === 0 : c === head);
    });
  }
  /* nhật ký kết quả: mỗi lần một bước lưu hoặc tải file */
  var curStep = '', curPart = '';
  function logOut(name, how) {
    if (!curStep || !name) return;
    var lg = lsGet('lami-log', []), now = Date.now();
    if (lg.some(function (x) { return x.name === name && now - x.t < 8000; })) return;
    lg.unshift({ n: curStep, name: String(name), t: now, how: how || '' });
    lsSet('lami-log', lg.slice(0, 300));
    var d = new Date(), wm = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    if (wm === workMonth()) setDone(curStep, true);
    try { if (host) side(page); } catch (e) {}
  }
  function carryRule(fileName) { for (var id in CARRY) { var r = NAMES.filter(function (x) { return x.id === id; })[0]; if (r && outMatch(r, fileName)) return r; } return null; }
  function saveLast(name, blob) {
    var r = carryRule(name); if (!r || !blob) return;
    kv('last:' + r.id, { name: String(name), blob: blob, t: Date.now() }).then(function () { try { carryUI(); } catch (e) {} }).catch(function () {});
  }
  window.lamiLuu = function (name, blob) { var nn = lamiTen(name); try { logOut(nn); } catch (e) {} try { if (blob) saveLast(nn, blob); } catch (e) {} return nn; };


  /* ---------- Kết quả cũ vào Lưu trữ: trước khi ghi file kết quả, chuyển bản trước đó (cùng loại) vào Lưu trữ/Kết quả cũ/<bước> ---------- */
  (function () {
    if (typeof FileSystemDirectoryHandle === 'undefined') return;
    var P = FileSystemDirectoryHandle.prototype; if (P.__lamiArch) return; P.__lamiArch = true;
    var orig = P.getFileHandle, written = {};
    var norm = function (t) { return String(t).normalize('NFC').toLowerCase(); };
    var plainN = function (t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[_\s]+/g, ' ').trim(); };
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var stamp = function (t) { var d = new Date(t || Date.now()); return p2(d.getDate()) + '-' + p2(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + p2(d.getHours()) + 'h' + p2(d.getMinutes()); };
    async function subDirByName(d, name) { var want = plainN(name); for await (var en of d.entries()) if (en[1].kind === 'directory' && plainN(en[0]) === want) return en[1]; return d.getDirectoryHandle(name, { create: true }); }
    async function archDir(here) {
      var st = STEPS.filter(function (x) { return x.n === curStep; })[0], label = curStep ? curStep + ' ' + (st ? st.title : '') : 'Khác';
      var root = null; try { root = await getDir(); if (root && (await root.queryPermission({ mode: 'readwrite' })) !== 'granted') root = null; } catch (e) { root = null; }
      var base = root || here; var lt = await subDirByName(base, 'Lưu trữ'); var kq = await subDirByName(lt, 'Kết quả cũ'); return subDirByName(kq, label.trim());
    }
    async function archiveFor(dir, name) {
      var rule = null; for (var i = 0; i < NAMES.length; i++) if (outMatch(NAMES[i], name)) { rule = NAMES[i]; break; }
      if (!rule) return;
      var hasCap = /\((?!\?)/.test(rule.re.source), victims = [];
      for await (var en of dir.entries()) {
        var n = en[0], e = en[1]; if (e.kind !== 'file' || written[dir.name + '/' + n] || /^[~.$]/.test(n)) continue;
        var same = norm(n) === norm(name) || norm(lamiTen(n)) === norm(name);
        if (same || (outMatch(rule, n) && (rule.per || !hasCap))) victims.push({ n: n, e: e, same: norm(n) === norm(name) });
      }
      if (!victims.length) return;
      var ad = await archDir(dir);
      for (var j = 0; j < victims.length; j++) {
        var v = victims[j], f = await v.e.getFile(), dot = v.n.lastIndexOf('.'), b = dot > 0 ? v.n.slice(0, dot) : v.n, ext = dot > 0 ? v.n.slice(dot) : '';
        var tn = b + ' - bản ' + stamp(f.lastModified) + ext, k = 2;
        while (true) { try { await ad.getFileHandle(tn); tn = b + ' - bản ' + stamp(f.lastModified) + ' ' + (k++) + ext; } catch (x) { break; } }
        var fh = await orig.call(ad, tn, { create: true }), w = await fh.createWritable(); await w.write(f); await w.close();
        if (!v.same) await dir.removeEntry(v.n);
      }
    }
    P.getFileHandle = async function (name, opt) {
      if (opt && opt.create) {
        try { await archiveFor(this, String(name)); } catch (e) { try { console.warn('Lưu trữ bản cũ không được:', e); } catch (x) { } }
        written[this.name + '/' + String(name)] = 1;
      }
      return orig.call(this, name, opt);
    };
  })();

  /* ---------- thư mục dữ liệu chung ---------- */
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('lami-du-lieu-chung', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function kv(k, v, del) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('kv', v === undefined && !del ? 'readonly' : 'readwrite').objectStore('kv');
        var r = del ? t.delete(k) : (v === undefined ? t.get(k) : t.put(v, k));
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
      });
    });
  }
  function getDir() { try { return kv('dir').catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  function saveDir(h) { try { return kv('dir', h).catch(function () {}); } catch (e) { return Promise.resolve(); } }
  function forgetDir() { try { return kv('dir', undefined, true).catch(function () {}); } catch (e) { return Promise.resolve(); } }
  var embedded = (function () { try { return window.parent !== window && window.parent.document.documentElement.hasAttribute('data-lami-host'); } catch (e) { return false; } })();
  if (embedded) { try { if (!window.claude && window.parent.claude) window.claude = window.parent.claude; } catch (e) {} }
  var framed = (function () { try { if (embedded) return window.parent !== window.top; return window.top !== window.self; } catch (e) { return true; } })();

  /* ---------- tải file: đổi tên, và dùng "downloads" khi trang chạy trong Claude ---------- */
  var dlNs = null;
  try { if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { dlNs = d; }).catch(function () {}); } catch (e) {}
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a) return;
    var nm = a.getAttribute('download'); if (nm) { var nn = lamiTen(nm); if (nn !== nm) a.setAttribute('download', nn); try { logOut(nn); } catch (er) {} }
    var href = a.getAttribute('href') || '';
    if (/^(blob:|data:)/.test(href) && carryRule(a.getAttribute('download') || '')) { var dn = a.getAttribute('download'); fetch(href).then(function (r) { return r.blob(); }).then(function (b) { saveLast(dn, b); }).catch(function () {}); }
    if (!dlNs || !/^(blob:|data:)/.test(href)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    fetch(href).then(function (r) { return r.blob(); })
      .then(function (b) { return dlNs.save({ filename: a.getAttribute('download') || 'Kết quả.xlsx', data: b }); })
      .catch(function (err) { console.warn('Không lưu được file:', err); });
  }, true);

  /* ---------- menu bên trái ---------- */
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var FONT = '"Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif', ROUND = '"Bricolage Grotesque","Be Vietnam Pro",system-ui,sans-serif';
  var CSS = ':host{all:initial;--sb:#FFFFFF;--sk:#1C2551;--sm:#5A6290;--sh:#E3E8FF;--ln:#1C2551}' +
    ':host([data-dark]){--sb:#1C2246;--sk:#EEF0FF;--sm:#A9B0DA;--sh:#262D5C;--ln:#0A0D22}' +
    '@media (prefers-color-scheme:dark){:host(:not([data-light])){--sb:#1C2246;--sk:#EEF0FF;--sm:#A9B0DA;--sh:#262D5C;--ln:#0A0D22}}' +
    '*{box-sizing:border-box}' +
    '.side{position:fixed;left:0;top:0;bottom:0;width:256px;z-index:2147483000;background:var(--sb);border-right:2.5px solid var(--ln);' +
    'display:flex;flex-direction:column;font:15px/1.35 ' + FONT + ';color:var(--sk);transition:transform .25s}' +
    '.brand{display:flex;align-items:center;gap:12px;padding:18px 18px 10px;text-decoration:none;color:inherit}' +
    '.brand img{width:48px;height:48px;border-radius:14px;border:2px solid #1C2551;box-shadow:3px 3px 0 #1C2551}' +
    '.brand b{display:block;font:800 24px/1 ' + ROUND + ';color:var(--sk);letter-spacing:-.01em}.brand small{font-size:12.5px;color:var(--sm)}' +
    '.pg{margin:4px 18px 8px;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sm)}' +
    '.pg i{flex:1;height:7px;border-radius:9px;background:var(--ln);overflow:hidden}.pg i b{display:block;height:100%;border-radius:9px;background:#2F5BFF}' +
    'nav{flex:1;overflow-y:auto;padding:2px 12px 12px;scrollbar-width:thin}' +
    '.g{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--sm);margin:14px 8px 4px}' +
    '.g span{width:8px;height:8px;border-radius:50%}' +
    'a.it{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:14px;text-decoration:none;color:inherit;font-weight:600;margin:2px 0;min-height:44px;transition:background .15s}' +
    'a.it:hover{background:var(--sh)}' +
    'a.it .i{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;flex:none;font-size:16px;background:var(--sh)}' +
    'a.it .t{flex:1;min-width:0}a.it .no{font-size:11px;font-weight:800;display:block;line-height:1.1;opacity:.8}' +
    'a.it.on{background:#2F5BFF;color:#fff;box-shadow:3px 3px 0 #1C2551;outline:2px solid #1C2551;outline-offset:-2px}' +
    'a.it.on .i{background:rgba(255,255,255,.25)!important}a.it.on .no{color:#DCE4FF!important;opacity:1}' +
    '.dot{width:18px;height:18px;border-radius:50%;background:#2bb673;color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;flex:none}' +
    'a.it.on .dot{background:#fff;color:#2bb673}' +
    '.foot{padding:8px 12px 14px;border-top:2px solid var(--sh)}' +
    'a:focus-visible,button:focus-visible{outline:3px solid #FFC93C;outline-offset:1px}' +
    '.fab{display:none;position:fixed;left:12px;bottom:14px;z-index:2147483001;border:0;border-radius:999px;padding:11px 18px;font:700 15px ' + FONT + ';' +
    'background:#2F5BFF;color:#fff;border:2px solid #1C2551;box-shadow:3px 3px 0 #1C2551;cursor:pointer}' +
    '.shade{display:none;position:fixed;inset:0;background:rgba(18,22,46,.4);z-index:2147482999}' +
    '@media (max-width:899px){.side{transform:translateX(-105%);box-shadow:0 0 30px rgba(0,0,0,.25)}.open .side{transform:none}.fab{display:block}.open .shade{display:block}.open .fab{left:auto;right:14px}}' +
    '@media (prefers-reduced-motion:reduce){.side,a.it{transition:none}}';
  var host = null, base = '', page = '', inTool = false;
  function side(active) {
    page = active;
    if (!host) {
      host = document.createElement('lami-side');
      host.style.cssText = 'display:block';
      document.body.insertBefore(host, document.body.firstChild);
      host.attachShadow({ mode: 'open' });
      var st = document.createElement('style');
      st.textContent = '@media (min-width:900px){html{padding-left:256px!important}}';
      if (!document.querySelector('link[data-lami-font]')) { var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.setAttribute('data-lami-font', ''); lk.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap'; (document.head || document.documentElement).appendChild(lk); }
      (document.head || document.documentElement).appendChild(st);
    }
    var th = settings().theme;
    host.toggleAttribute('data-dark', th === 'dark'); host.toggleAttribute('data-light', th === 'light');
    var done = doneMap();
    var home = base + 'index.html';
    var item = function (id, href, ic, title, no, dot, g) {
      return '<a class="it' + (id === active ? ' on' : '') + '" href="' + href + '"' + (id === active ? ' aria-current="page"' : '') + '><span class="i" aria-hidden="true"' + (g ? ' style="background:' + g.c + '"' : '') + '>' + ic + '</span><span class="t">' +
        (no ? '<span class="no"' + (g ? ' style="color:' + g.d + '"' : '') + '>Bước ' + no + '</span>' : '') + esc(title) + '</span>' + (dot ? '<span class="dot" title="Đã làm tháng này">✓</span>' : '') + '</a>';
    };
    var nd = STEPS.filter(function (x) { return done[x.n]; }).length, wmn = workMonth().split('-');
    var h = '<style>' + CSS + '</style><div class="wrap"><div class="shade"></div><aside class="side" aria-label="Menu LAMI">' +
      '<a class="brand" href="' + home + '#trang-chu"><img src="logo.svg" alt=""><span><b>LAMI Desk</b><small>Bàn làm việc kế toán sàn</small></span></a>' +
      '<div class="pg" title="Tiến độ tháng làm việc">T' + (+wmn[1]) + ' <i><b style="width:' + (nd * 100 / STEPS.length) + '%"></b></i> ' + nd + '/' + STEPS.length + '</div><nav>' +
      item('trang-chu', (inTool ? home : '') + '#trang-chu', '🏠', 'Trang chủ') +
      item('chay-thang', (inTool ? home : '') + '#chay-thang', '🚀', 'Chạy cả tháng') +
      item('du-lieu-dau-vao', (inTool ? home : '') + '#du-lieu-dau-vao', '📥', 'Dữ liệu đầu vào') +
      item('ket-qua', (inTool ? home : '') + '#ket-qua', '📤', 'Kết quả') +
      item('ten-du-lieu', (inTool ? home : '') + '#ten-du-lieu', '📁', 'Tên dữ liệu');
    STAGES.forEach(function (g, gi) {
      h += '<div class="g"><span style="background:' + g.d + '"></span>' + esc(g.name) + '</div>';
      STEPS.filter(function (s) { return s.stage === g.id; }).forEach(function (s) {
        h += item(s.n, s.file, s.ic, s.title, s.n, done[s.n], g);
      });
    });
    h += '</nav><div class="foot">' + item('cai-dat', (inTool ? home : '') + '#cai-dat', '⚙️', 'Cài đặt') + '</div></aside>' +
      '<button class="fab" type="button" aria-expanded="false">☰ Menu</button></div>';
    host.shadowRoot.innerHTML = h;
    var w = host.shadowRoot.querySelector('.wrap'), fab = host.shadowRoot.querySelector('.fab');
    fab.addEventListener('click', function () { var o = w.classList.toggle('open'); fab.setAttribute('aria-expanded', o); fab.textContent = o ? '✕ Đóng' : '☰ Menu'; });
    host.shadowRoot.querySelector('.shade').addEventListener('click', function () { w.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); });
    host.shadowRoot.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { w.classList.remove('open'); }); });
  }

  /* dải nhỏ trên đầu công cụ: bước mấy, cần làm trước, bước trước / sau */
  /* ---------- hộp "File cần có" cho từng bước ---------- */
  var AUTO_RUN = { '01': 1, '03': 1, '04': 1, '05': 1, '06': 1 };
  function outsOf(n) { var seen = {}; return NAMES.filter(function (x) { return x.step === n; }).map(function (x) { return x.to.replace(/\{1\}-\{2\}/g, 'mm-yyyy').replace(/T\{1\} \{2\}/g, 'Tmm yyyy').replace(/\{1\}/g, '…').replace(/\{2\}/g, '…'); }).filter(function (t) { if (seen[t]) return false; seen[t] = 1; return true; }); }
  function showFiles(n) {
    if (n === 'all') return showAll();
    var s = byN[n]; if (!s) return;
    var old = document.querySelector('lami-files'); if (old) old.remove();
    var el = document.createElement('lami-files'); document.body.appendChild(el);
    var r = el.attachShadow({ mode: 'open' });
    var li = function (x) { return '<li><b>' + esc(x[0]) + '</b>' + (x[1] ? '<small>' + esc(x[1]) + '</small>' : '') + '</li>'; };
    var outs = outsOf(n);
    r.innerHTML = '<style>:host{all:initial}.bg{position:fixed;inset:0;background:rgba(18,22,46,.45);display:grid;place-items:center;z-index:2147483000;padding:16px}' +
      '.bx{font:15px/1.5 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1C2551;background:#FFFFFF;border:2.5px solid #1C2551;border-radius:18px;max-width:640px;width:100%;max-height:88vh;overflow:auto;padding:22px 24px;box-shadow:8px 8px 0 #1C2551}' +
      'h2{margin:0 0 4px;font-size:20px}h3{margin:16px 0 6px;font-size:15px;color:#2F5BFF}p{margin:4px 0;color:#5A6290;font-size:14px}ul{margin:0;padding-left:20px}li{margin:5px 0}li small{display:block;color:#5A6290;font-size:13px}' +
      '.tg{display:inline-block;background:#e4f6ec;color:#11553a;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:700;margin-top:6px}.tg.m{background:#fff4c9;color:#5c4300}' +
      '.ft{display:flex;gap:8px;justify-content:flex-end;margin-top:18px}button,a.b{font:inherit;font-weight:700;border:2px solid #1C2551;border-radius:12px;padding:8px 18px;cursor:pointer;background:#fff;color:#1C2551;text-decoration:none;box-shadow:3px 3px 0 #1C2551}a.b{background:#2F5BFF;color:#fff}' +
      'button:focus-visible,a:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}@media (prefers-color-scheme:dark){.bx{background:#1C2246;color:#EEF0FF}p,li small{color:#A9B0DA}}</style>' +
      '<div class="bg"><div class="bx" role="dialog" aria-modal="true" aria-label="File cần có cho bước ' + n + '">' +
      '<h2>' + s.ic + ' ' + n + '. ' + esc(s.title) + '</h2><p>' + esc(s.sub) + '</p>' +
      (AUTO_RUN[n] ? '<span class="tg">🚀 “Chạy cả tháng” tự tìm file trong thư mục DỮ LIỆU LAMI</span>' : '<span class="tg m">✋ Chọn file bằng tay</span>') +
      (s.needs.length ? '<h3>Làm trước</h3><p>' + s.needs.map(function (k) { return 'Bước ' + k + ' · ' + esc(byN[k].title); }).join('<br>') + '</p>' : '') +
      '<h3>📥 File cần có</h3><ul>' + s.inputs.map(li).join('') + '</ul>' +
      (outs.length ? '<h3>📤 Kết quả trả về</h3><ul>' + outs.map(function (t) { return '<li><b>' + esc(t) + '</b></li>'; }).join('') + '</ul>' : '') +
      (s.note ? '<h3>Lưu ý</h3><p>' + esc(s.note) + '</p>' : '') +
      '<div class="ft">' + (inTool && curStep === n ? '' : '<a class="b" href="' + s.file + '">Mở bước ' + n + '</a>') + '<button type="button" class="x">Đóng</button></div></div></div>';
    var close = function () { el.remove(); document.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc_);
    r.querySelector('.x').onclick = close; r.querySelector('.bg').onclick = function (e) { if (e.target.classList.contains('bg')) close(); };
    setTimeout(function () { r.querySelector('.x').focus(); }, 30);
  }
  function showAll() {
    var old = document.querySelector('lami-files'); if (old) old.remove();
    var el = document.createElement('lami-files'); document.body.appendChild(el);
    var r = el.attachShadow({ mode: 'open' });
    r.innerHTML = '<style>:host{all:initial}.bg{position:fixed;inset:0;background:rgba(18,22,46,.45);display:grid;place-items:center;z-index:2147483000;padding:16px}' +
      '.bx{font:14.5px/1.45 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1C2551;background:#FFFFFF;border:2.5px solid #1C2551;border-radius:18px;max-width:760px;width:100%;max-height:88vh;overflow:auto;padding:22px 24px;box-shadow:8px 8px 0 #1C2551}' +
      'h2{margin:0 0 10px;font-size:20px}section{border-top:1.5px solid #CBD2F5;padding:10px 0}h3{margin:0 0 4px;font-size:15px}h3 a{color:#2F5BFF;text-decoration:none}h3 small{font-weight:600;color:#11553a;font-size:12.5px;margin-left:6px}h3 small.m{color:#8a5a00}' +
      'ul{margin:2px 0;padding-left:20px}li{margin:2px 0}li small{color:#5A6290}.o{font-size:13.5px;color:#5A6290}.ft{display:flex;justify-content:flex-end;margin-top:12px}' +
      'button{font:inherit;font-weight:700;border:2px solid #1C2551;border-radius:12px;padding:8px 18px;cursor:pointer;background:#2F5BFF;color:#fff;box-shadow:3px 3px 0 #1C2551}button:focus-visible{outline:3px solid #FFC93C;outline-offset:2px}' +
      '@media (prefers-color-scheme:dark){.bx{background:#1C2246;color:#EEF0FF}li small,.o{color:#A9B0DA}}</style>' +
      '<div class="bg"><div class="bx" role="dialog" aria-modal="true" aria-label="File cần có cho từng bước"><h2>📋 File cần có cho từng bước</h2>' +
      STEPS.map(function (s) { var outs = outsOf(s.n); return '<section><h3><a href="' + s.file + '">' + s.ic + ' ' + s.n + '. ' + esc(s.title) + '</a>' + (AUTO_RUN[s.n] ? '<small>🚀 chạy cả tháng tự tìm</small>' : '<small class="m">✋ chọn tay</small>') + '</h3><ul>' +
        s.inputs.map(function (x) { return '<li>' + esc(x[0]) + (x[1] ? ' <small>– ' + esc(x[1]) + '</small>' : '') + '</li>'; }).join('') + '</ul>' + (outs.length ? '<div class="o">📤 Kết quả: ' + outs.map(esc).join(' · ') + '</div>' : '') + '</section>'; }).join('') +
      '<div class="ft"><button type="button" class="x">Đóng</button></div></div></div>';
    var close = function () { el.remove(); document.removeEventListener('keydown', k); }; var k = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', k); r.querySelector('.x').onclick = close; r.querySelector('.bg').onclick = function (e) { if (e.target.classList.contains('bg')) close(); };
    setTimeout(function () { r.querySelector('.x').focus(); }, 30);
  }
  function strip_(n) {
    var s = byN[n]; if (!s) return;
    var g = STAGES.filter(function (x) { return x.id === s.stage; })[0];
    var i = STEPS.indexOf(s), prev = STEPS[i - 1], next = STEPS[i + 1];
    var el = document.createElement('lami-strip'); el.style.cssText = 'display:block';
    if (embedded) el.setAttribute('data-embed', '');
    var hostNode = host && host.nextSibling ? host.nextSibling : document.body.firstChild;
    document.body.insertBefore(el, hostNode);
    var r = el.attachShadow({ mode: 'open' });
    var chip = function (k) { var o = byN[k]; return '<a class="c" href="' + o.file + '">' + k + ' · ' + esc(o.title) + '</a>'; };
    r.innerHTML = '<style>:host{all:initial;display:block}' +
      '.s{font:14px/1.4 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1C2551;background:#FFFFFF;border-bottom:2.5px solid #1C2551;' +
      'display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px max(14px,2.5vw)}' +
      '.n{font:800 19px/1 "Bricolage Grotesque","Be Vietnam Pro",sans-serif;border:2px solid #1C2551;color:' + g.d + ';background:' + g.c + ';border-radius:12px;padding:6px 10px 3px}.t{font-weight:700;flex:1 1 200px}' +
      '.c{background:#E3E8FF;color:#1C2551;border:1.5px solid #1C2551;border-radius:8px;padding:2px 10px;font-weight:700;font-size:12.5px;text-decoration:none}.c:hover{background:#2F5BFF;color:#fff}' +
      '.m{font-size:12.5px;color:#5A6290}.p{display:flex;gap:6px}.p .fi{font:inherit;font-weight:700;font-size:13px;border:2px solid #1C2551;border-radius:10px;padding:4px 12px;cursor:pointer;background:#2F5BFF;color:#fff;box-shadow:2px 2px 0 #1C2551}.p a{border:2px solid #1C2551;border-radius:10px;padding:4px 12px;color:#1C2551;text-decoration:none;font-weight:700;font-size:13px;background:#fff}.p a:hover{background:#2F5BFF;color:#fff}' +
      'a:focus-visible,button:focus-visible{outline:3px solid #FFC93C;outline-offset:1px}' +
      '.s.e{padding:6px 10px;border:0;background:none}.s.e:has(.cy[hidden]){display:none}' +
      '.cy{flex-basis:100%;display:grid;gap:6px}.cr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;background:#fff4c9;color:#5c4300;border-radius:14px;padding:7px 12px;font-size:13.5px}' +
      '.cr.ok{background:#e4f6ec;color:#11553a}.cr span{flex:1 1 260px}.cr small{opacity:.8}.cr em{font-style:normal;font-weight:700}' +
      '.cr button{font:inherit;font-weight:700;border:2px solid #1C2551;border-radius:10px;padding:6px 14px;min-height:34px;cursor:pointer;background:#2F5BFF;color:#fff}' +
      '@media (prefers-color-scheme:dark){.s{background:#1C2246;color:#EEF0FF;border-color:#0A0D22}.m{color:#A9B0DA}}</style>' +
      (embedded ? '<div class="s e"><div class="cy" hidden></div></div>' : '<div class="s"><span class="n">' + s.ic + ' ' + s.n + '</span><span class="t">' + esc(s.title) + '</span>' +
      (s.needs.length ? '<span class="m">Cần làm trước:</span>' + s.needs.map(chip).join('') : '') +
      '<span class="p"><button type="button" class="fi">📋 File cần có</button>' + (prev ? '<a href="' + prev.file + '">‹ ' + prev.n + '</a>' : '') + (next ? '<a href="' + next.file + '">' + next.n + ' ›</a>' : '') + '</span>' +
      '<div class="cy" hidden></div></div>');
    stripRoot = r; carryUI();
    var fb = r.querySelector('.fi'); if (fb) fb.onclick = function () { showFiles(n); };
    if (!embedded) try { document.title = s.n + ' · ' + document.title.replace(/^\d\d · /, ''); } catch (e) {}
  }

  /* ---------- nguồn tháng sau ---------- */
  function getKV(k) { try { return kv(k).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  /* ---------- thư mục từng bước: thư mục gốc (Cài đặt) chứa các thư mục con đánh số "01-03-05 ...", "04 ...", "05 ..." ---------- */
  function stepNums(name) { var m = /^\s*(\d{1,2}(?:\s*[-,]\s*\d{1,2})*)(?!\d)/.exec(String(name || '')); return m ? m[1].split(/\s*[-,]\s*/).map(Number) : []; }
  async function findSub(root, code) {
    var n = parseInt(code, 10), part = String(code).replace(/^\d+/, ''), best = null, score = -1;
    try {
      for await (var en of root.entries()) {
        var name = en[0], e = en[1]; if (e.kind !== 'directory') continue;
        var ns = stepNums(name); if (ns.indexOf(n) < 0) continue;
        var sc = part === 'a' ? (ns.length > 1 ? 2 : 1) : (ns.length === 1 ? 2 : 1);
        if (sc > score) { score = sc; best = e; }
      }
    } catch (e) {}
    return best;
  }
  async function perm(h, mode) {
    try { if ((await h.queryPermission({ mode: mode || 'readwrite' })) === 'granted') return true; return (await h.requestPermission({ mode: mode || 'readwrite' })) === 'granted'; } catch (e) { return false; }
  }
  /* Trả về { h, how: 'own'|'sub'|'root', root } — own: thư mục riêng đã chọn ở bước đó; sub: thư mục con đánh số trong thư mục gốc */
  async function openStepDir(code, mode) {
    var own = await getKV('dir:' + code);
    if (own && await perm(own, mode)) return { h: own, how: 'own' };
    var root = await getDir(); if (!root || !(await perm(root, mode))) return null;
    var sub = await findSub(root, code);
    return { h: sub || root, how: sub ? 'sub' : 'root', root: root };
  }
  async function stepDirName(code) { var own = await getKV('dir:' + code); if (own) return own.name; var root = await getDir(); return root ? root.name : null; }
  /* Trả về hàm ghi file (name, blob) vào thư mục của bước (+ thư mục con sub), dùng khi chạy tự động */
  async function folderSink(code, sub) {
    var r = await openStepDir(code); if (!r) return null; var d = r.h;
    if (sub) { var got = null; for await (var en of d.entries()) if (en[1].kind === 'directory' && en[0].toUpperCase().replace(/_/g, ' ') === sub.toUpperCase().replace(/_/g, ' ')) { got = en[1]; break; } d = got || await d.getDirectoryHandle(sub, { create: true }); }
    return async function (name, blob) { var fh = await d.getFileHandle(name, { create: true }); var w = await fh.createWritable(); await w.write(blob); await w.close(); return d.name + '/' + name; };
  }
  function setStepDir(code, h) { return kv('dir:' + code, h).catch(function () {}); }
  function forgetStepDir(code) { return kv('dir:' + code, undefined, true).catch(function () {}); }
  function setCarry(id, o) { return kv('carry:' + id, { name: o.name, blob: o.blob, t: o.t || Date.now(), set: Date.now() }); }
  function clearCarry(id) { return kv('carry:' + id, undefined, true); }
  var dd = function (t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); };
  function waitEl(sel, ms) {
    return new Promise(function (res) { var t0 = Date.now(); (function tick() { var el = document.querySelector(sel); if (el) return res(el); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 150); })(); });
  }
  var injected = false;
  function inject(list) {
    var bySel = {};
    list.forEach(function (x) { (bySel[x.sel] = bySel[x.sel] || []).push(x); });
    return Promise.all(Object.keys(bySel).map(function (sel) {
      return waitEl(sel, 6000).then(function (inp) {
        if (!inp) return 0;
        var dt = new DataTransfer(), arr = inp.multiple ? bySel[sel] : bySel[sel].slice(0, 1);
        arr.forEach(function (x) { dt.items.add(new File([x.blob], x.name, { type: x.blob.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', lastModified: x.t || Date.now() })); });
        inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.dispatchEvent(new Event('input', { bubbles: true }));
        return arr.length;
      });
    })).then(function (a) { return a.reduce(function (s, n) { return s + n; }, 0); });
  }
  var stripRoot = null;
  function carryUI() {
    if (!stripRoot || !curStep) return;
    var box = stripRoot.querySelector('.cy'); if (!box) return;
    var hasParts = byN[curStep] && byN[curStep].parts && !curPart;
    var mine = hasParts ? [] : Object.keys(CARRY).filter(function (id) { return CARRY[id].step === curStep && (!curPart || CARRY[id].part === curPart); });
    var outs = hasParts ? [] : Object.keys(CARRY).filter(function (id) { var r = NAMES.filter(function (x) { return x.id === id; })[0]; return r && r.step === curStep && (!curPart || CARRY[id].part === curPart); });
    Promise.all(mine.map(function (id) { return getKV('carry:' + id).then(function (c) { return c ? { id: id, c: c } : null; }); }).concat(
      outs.map(function (id) { return Promise.all([getKV('last:' + id), getKV('carry:' + id)]).then(function (a) { return a[0] ? { id: id, last: a[0], cur: a[1] } : null; }); }))).then(function (all) {
      var src = all.slice(0, mine.length).filter(Boolean), res = all.slice(mine.length).filter(Boolean), h = '';
      if (src.length) {
        h += '<div class="cr">⭐ <span>Nguồn từ lần trước: ' + src.map(function (x) { return '<b>' + esc(x.c.name) + '</b> <small>(' + esc(CARRY[x.id].what) + ', đặt ' + dd(x.c.set) + ')</small>'; }).join(', ') +
          '</span><button type="button" data-load>' + (injected ? 'Nạp lại' : 'Nạp vào') + '</button>' + (injected ? '<em>Đã nạp</em>' : '') + '</div>';
      }
      res.forEach(function (x) {
        var on = x.cur && x.cur.t === x.last.t;
        h += '<div class="cr ok">📤 <span>Vừa tạo <b>' + esc(x.last.name) + '</b>, dùng được cho tháng sau.</span>' +
          (on ? '<em>✓ Đã là nguồn tháng sau</em>' : '<button type="button" data-keep="' + x.id + '">⭐ Dùng làm nguồn tháng sau</button>') + '</div>';
      });
      box.innerHTML = h; box.hidden = !h;
      var lb = box.querySelector('[data-load]');
      if (lb) lb.onclick = function () { loadCarry(src); };
      box.querySelectorAll('[data-keep]').forEach(function (b) {
        b.onclick = function () { var x = res.filter(function (y) { return y.id === b.getAttribute('data-keep'); })[0]; setCarry(x.id, x.last).then(carryUI); };
      });
      if (src.length && !injected && settings().autoCarry && !carryUI.tried) { carryUI.tried = true; loadCarry(src); }
    });
  }
  var pageReady = new Promise(function (res) { var go = function () { setTimeout(res, 400); }; if (document.readyState === 'complete') go(); else window.addEventListener('load', go); });
  function loadCarry(src) {
    pageReady.then(function () { return inject(src.map(function (x) { return { sel: CARRY[x.id].sel, name: x.c.name, blob: x.c.blob, t: x.c.t }; })); }).then(function (n) { injected = n > 0; carryUI(); });
  }

  /* ---------- danh sách mã số shop (sửa ở Cài đặt, tải về được) ---------- */
  var SHOP_CODES_DEF = [
    ['NGUYỄN VŨ','S012','SHOPEE','Shopee1','SHOPEE 1','NVU_SHOPEE_1, Shopee 1'],
    ['NGUYỄN VŨ','S013','SHOPEE','Shopee Rapoo (Life Easy)','SHOPEE LIFE EASY','NVU_SHOPEE_LIFE_EASY, Shopee Life Easy, Shopee Rapoo'],
    ['NGUYỄN VŨ HCM','S014','SHOPEE','Shopee 2 (nguyenvusmartnest)','SHOPEE SMARTNEST','NVHCM_SHOPEE_SMART_NEST, Shopee Smart Nest, Shopee 2'],
    ['NGUYỄN VŨ HCM','S016','SHOPEE','Nguyễn Vũ Homytech','SHOPEE HOMYTECH','NVHCM_SHOPEE_HOMYTECH, Shopee Homytech'],
    ['NGUYỄN VŨ','S019','SHOPEE','Shopee WorkSpace Setup','SHOPEE SET UP','NVU_SHOPEE_SETUP, Shopee Setup, Shopee WorkSpace Setup'],
    ['NGUYỄN VŨ HCM','S024','SHOPEE','AOCvietnam --> TECHMART','SHOPEE VIETNAM AOC (NVHCM)','NVHCM_SHOPEE_TECHMART, NVHCM_SHOPEE_AOC, Shopee TechMart, Shopee AOC HCM, AOCvietnam'],
    ['NGUYỄN VŨ SÀI GÒN','S030','SHOPEE','Shopee Nguyễn Vũ Gears','SHOPEE NGUYỄN VŨ GEARS','NVSG_SHOPEE_GEARS, Shopee Gears, Shopee Nguyễn Vũ Gears'],
    ['NGUYỄN VŨ SÀI GÒN','S031','SHOPEE','VietNam AOC','SHOPEE AOC (NVSG)','NVSG_SHOPEE_VIETNAM_AOC, Shopee AOC - NVSG, VietNam AOC'],
    ['CN NGUYỄN VŨ','S032','SHOPEE','Shopee Monitor','Shopee MONITOR','NVCN1_SHOPEE_MONITOR, Shopee Monitor'],
    ['CN NGUYỄN VŨ','S033','SHOPEE','Shopee Philips','SHOPEE PHILIPS','NVCN1_SHOPEE_PHILIPS, Shopee Philips'],
    ['CN NGUYỄN VŨ','S036','SHOPEE','Nguyễn Vũ Flash Sale','Shopee Flash Sale','NVCN1_SHOPEE_FLASH_SALE, Shopee Flash Sale'],
    ['NGUYỄN VŨ SÀI GÒN','S038','SHOPEE','Nguyễn Vũ Flash Sale 2','Shopee Flash Sale 2','NVSG_SHOPEE_FLASH_SALE_2, Shopee Flash Sale 2, Shopee Flash Sale 2-NVSG'],
    ['NGUYỄN VŨ CN3','S039','SHOPEE','Nguyễn Vũ Flash Sale 3','Shopee Flash Sale 3','NVCN3_SHOPEE_FLASH_SALE_3, Shopee Flash Sale 3'],
    ['CN NGUYỄN VŨ','S042','SHOPEE','Nguyễn Vũ Flash Sale 4','Shopee Flash Sale 4','NVCN1_SHOPEE_FLASH_SALE_4, Shopee Flash Sale 4'],
    ['NGUYỄN VŨ','S001','TIKI','Tiki1','TIKI 1','TIKI 1'],
    ['NGUYỄN VŨ SÀI GÒN','S002','TIKI','Tiki2','TIKI 2','TIKI 2'],
    ['NGUYỄN VŨ HCM','S003','TIKI','Tiki Logitech','TIKI LOGI 1','TIKI LOGI 1, Tiki Logitech'],
    ['NGUYỄN VŨ','S004','TIKI','Tiki Rapoo','TIKI RAPOO','TIKI RAPOO'],
    ['NGUYỄN VŨ','S018','TIKI','TIki Logitech 2','TIKI LOGI 2','TIKI LOGI 2, TIKI LOGITECH 2, TIKI LOGITECH OFFICIAL STORE (LOGI 2)'],
    ['NGUYỄN VŨ','S015','TIKTOK','Tiktok 1','TIKTOK 1','TIKTOK 1'],
    ['NGUYỄN VŨ','S017','TIKTOK','AOC Tiktok','TIKTOK AOC','TIKTOK AOC, AOC Tiktok'],
    ['NGUYỄN VŨ','S029','TIKTOK','TikTok Microsoft','TIKTOK Microsoft','TIKTOK MICROSOFT'],
    ['NGUYỄN VŨ','S034','TIKTOK','TikTok Philips','TikTok Philips','TIKTOK PHILIPS'],
    ['NGUYỄN VŨ','S035','TIKTOK','TikTok Hardwware','Tiktok Hardware','TIKTOK HARDWARE'],
    ['CN NGUYỄN VŨ','S037','TIKTOK','Nguyễn Vũ Flash Sale','TikTok Flash Sale','TIKTOK FLASH SALE'],
    ['CN NGUYỄN VŨ','S040','TIKTOK','Nguyễn Vũ Audio&Gear','Tiktok Audio & Gear','TIKTOK AUDIO&GEAR, TikTok Audio & Gear'],
    ['NGUYỄN VŨ HCM','S041','TIKTOK','TikTok TechMart','TikTok TechMart','TIKTOK TECHMART']
  ].map(function (r) { return { phapNhan: r[0], ma: r[1], san: r[2], ten: r[3], nhom: r[4], khoa: r[5] }; });
  var SHOP_CODE_COLS = [['phapNhan', 'PHÁP NHÂN'], ['ma', 'MÃ SỐ'], ['san', 'SÀN'], ['ten', 'TÊN SHOP'], ['nhom', 'NHÓM'], ['khoa', 'TÊN TRONG FILE (khóa để tool nhận shop)']];
  function shopCodes() { var v = lsGet('lami-ma-so', null); return (v && v.length) ? v : SHOP_CODES_DEF.slice(); }
  function setShopCodes(v) { if (v) lsSet('lami-ma-so', v); else { try { localStorage.removeItem('lami-ma-so'); } catch (e) {} } }
  function shopKey_(x) { return String(x || '').normalize('NFC').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function codeOf(shop, san) {
    var k = shopKey_(shop); if (!k) return '';
    var sk = shopKey_(san), L = shopCodes(), D = SHOP_CODES_DEF, hit = [];
    var keysOf = function (r) { var ks = String(r.khoa || '').split(/[,;\n]/); for (var d = 0; d < D.length; d++) if (D[d].ma === r.ma) ks = ks.concat(String(D[d].khoa || '').split(/[,;\n]/)); return ks; };
    for (var i = 0; i < L.length; i++) { var ks = keysOf(L[i]); for (var j = 0; j < ks.length; j++) if (ks[j].trim() && shopKey_(ks[j]) === k) return L[i].ma; }
    for (var i2 = 0; i2 < L.length; i2++) if (shopKey_(L[i2].nhom) === k || shopKey_(L[i2].ten) === k) hit.push(L[i2]);
    if (hit.length > 1 && sk) hit = hit.filter(function (r) { return shopKey_(r.san) === sk || sk.indexOf(shopKey_(r.san)) >= 0; });
    return hit.length === 1 ? hit[0].ma : '';
  }
  /* Tự thêm cột “Mã số” vào mọi file Excel tool xuất ra (sheet có cột tên shop) */
  var SHOP_HDR = ['TÊNSHOP', 'SHOP', 'FANPAGE', 'FANPAGE/GIANHÀNG', 'GIANHÀNG', 'TÊNGIANHÀNG'], SAN_HDR = ['KÊNH', 'KÊNHBÁNHÀNG', 'SÀN', 'SÀNTHƯƠNGMẠIĐIỆNTỬ'];
  var hz = function (x) { return String(x == null ? '' : (x && x.richText ? x.richText.map(function (t) { return t.text; }).join('') : x)).normalize('NFC').toUpperCase().replace(/\s+/g, ''); };
  function codeTagExcelJS(wb) {
    try { wb.eachSheet(function (ws) {
      if (/^DL_/i.test(ws.name) || ws.state === 'hidden' || ws.state === 'veryHidden') return;
      var hr = 0, sc = 0, nc = 0, last = 0, has = false;
      for (var r = 1; r <= Math.min(12, ws.rowCount) && !hr; r++) { var row = ws.getRow(r), s0 = 0, n0 = 0, l0 = 0, h0 = false;
        row.eachCell(function (c, i) { var t = hz(c.value); if (t) l0 = i; if (SHOP_HDR.indexOf(t) >= 0 && !s0) s0 = i; if (SAN_HDR.indexOf(t) >= 0 && !n0) n0 = i; if ((t === 'MÃSỐ' || t === 'MÃSỐSHOP') && !h0) h0 = i; });
        if (s0) { hr = r; sc = s0; nc = n0; last = l0; has = h0; } }
      if (!hr) return;
      var col = has || last + 1, hc = ws.getCell(hr, col), src = ws.getCell(hr, sc);
      if (!has) { hc.value = 'Mã số'; try { hc.style = JSON.parse(JSON.stringify(src.style || {})); } catch (e) {} }
      var n = 0;
      for (var r2 = hr + 1; r2 <= ws.rowCount; r2++) { var v = ws.getCell(r2, sc).value; if (v == null || v === '') continue; if (ws.getCell(r2, col).value) continue; var c2 = codeOf(hz(v) && (v.richText ? v.richText.map(function (t) { return t.text; }).join('') : v), nc ? ws.getCell(r2, nc).value : ''); if (c2) { ws.getCell(r2, col).value = c2; n++; } }
      if (ws.getColumn(col).width == null || ws.getColumn(col).width < 8) ws.getColumn(col).width = 9;
      if (ws.autoFilter && typeof ws.autoFilter === 'object' && ws.autoFilter.to && ws.autoFilter.to.column === last) ws.autoFilter.to.column = col;
    }); } catch (e) { console.warn('Mã số:', e); }
  }
  function codeTagSheetJS(wb) {
    try { var X = window.XLSX; if (!X || !wb || !wb.SheetNames) return;
      wb.SheetNames.forEach(function (nm) { var ws = wb.Sheets[nm]; if (!ws || !ws['!ref'] || /^DL_/i.test(nm)) return;
        var R = X.utils.decode_range(ws['!ref']), hr = -1, sc = -1, nc = -1, has = false;
        for (var r = R.s.r; r <= Math.min(R.e.r, R.s.r + 11) && hr < 0; r++) { var s0 = -1, n0 = -1, h0 = false;
          for (var c = R.s.c; c <= R.e.c; c++) { var cell = ws[X.utils.encode_cell({ r: r, c: c })], t = cell ? hz(cell.v) : ''; if (SHOP_HDR.indexOf(t) >= 0 && s0 < 0) s0 = c; if (SAN_HDR.indexOf(t) >= 0 && n0 < 0) n0 = c; if ((t === 'MÃSỐ' || t === 'MÃSỐSHOP') && h0 === false) h0 = c; }
          if (s0 >= 0) { hr = r; sc = s0; nc = n0; has = h0; } }
        if (hr < 0) return;
        var col = has !== false ? has : R.e.c + 1; if (has === false) ws[X.utils.encode_cell({ r: hr, c: col })] = { t: 's', v: 'Mã số' };
        for (var r2 = hr + 1; r2 <= R.e.r; r2++) { var sv = ws[X.utils.encode_cell({ r: r2, c: sc })]; if (!sv || sv.v == null || sv.v === '') continue; var nv = nc >= 0 ? ws[X.utils.encode_cell({ r: r2, c: nc })] : null; var cur = ws[X.utils.encode_cell({ r: r2, c: col })]; if (cur && cur.v) continue; var cd = codeOf(sv.v, nv ? nv.v : ''); if (cd) ws[X.utils.encode_cell({ r: r2, c: col })] = { t: 's', v: cd }; }
        if (col > R.e.c) R.e.c = col; ws['!ref'] = X.utils.encode_range(R); if (ws['!cols']) ws['!cols'][col] = { wch: 9 };
      });
    } catch (e) { console.warn('Mã số:', e); }
  }
  function hookCodeTag() {
    try { var E = window.ExcelJS; if (E && E.Workbook && !E.__lamiTag) { var p = new E.Workbook().xlsx.constructor.prototype; ['writeBuffer', 'write'].forEach(function (m) { var o = p[m]; if (o) p[m] = function () { if (!this.__noCode) codeTagExcelJS(this.workbook); return o.apply(this, arguments); }; }); E.__lamiTag = 1; } } catch (e) {}
    try { var X = window.XLSX; if (X && X.write && !X.__lamiTag) { ['write', 'writeFile', 'writeFileXLSX'].forEach(function (m) { var o = X[m]; if (o) X[m] = function (wb) { codeTagSheetJS(wb); return o.apply(this, arguments); }; }); X.__lamiTag = 1; } } catch (e) {}
  }
  hookCodeTag(); document.addEventListener('DOMContentLoaded', hookCodeTag); window.addEventListener('load', hookCodeTag); setTimeout(hookCodeTag, 1500); setTimeout(hookCodeTag, 5000);

  var cs = document.currentScript;
  window.LAMI = { showFiles: showFiles, outsOf: outsOf, AUTO_RUN: AUTO_RUN, embedded: embedded, INPUTS: INPUTS, STEPS: STEPS, STAGES: STAGES, NAMES: NAMES, byN: byN, getDir: getDir, saveDir: saveDir, forgetDir: forgetDir, framed: framed,
    shopCodes: shopCodes, setShopCodes: setShopCodes, codeOf: codeOf, SHOP_CODE_COLS: SHOP_CODE_COLS, SHOP_CODES_DEF: SHOP_CODES_DEF,
    settings: settings, setSetting: setSetting, workMonth: workMonth, dataMonth: dataMonth, doneMap: doneMap, setDone: setDone, overrides: overrides, setOverride: setOverride,
    fname: lamiTen, outMatch: outMatch, CARRY: CARRY, getKV: getKV, openStepDir: openStepDir, folderSink: folderSink, stepDirName: stepDirName, setStepDir: setStepDir, forgetStepDir: forgetStepDir, findSub: findSub, stepNums: stepNums, setKV: function (k, v) { return kv(k, v); }, delKV: function (k) { return kv(k, undefined, true); }, setCarry: setCarry, clearCarry: clearCarry, log: function () { return lsGet('lami-log', []); }, clearLog: function () { lsSet('lami-log', []); }, preview: preview, keepOk: keepOk, side: side, esc: esc };
  applyTheme();
  if (cs && cs.dataset && cs.dataset.step) { inTool = true; curStep = cs.dataset.step; curPart = cs.dataset.part || '';
    if (embedded) { strip_(curStep); return; } side(cs.dataset.step); strip_(cs.dataset.step); }
})();
