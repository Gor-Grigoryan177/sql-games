-- =====================================================
-- Yerevan Food · SQL առաքելություններ (խաղ 1, հեշտ)
-- SQLyog-ի համար
-- 1) Միացիր MySQL-ին (Ctrl + M → Connect)
-- 2) File → Open SQL Script… (Ctrl + O) → ընտրիր այս ֆայլը
-- 3) Գործարկիր ամբողջը՝ կրկնակի կանաչ սլաք ▶▶ (Execute All Queries)
-- 4) Ձախում սեղմիր F5, որ երևա yerevan_food բազան
-- Կրկին գործարկելը բազան վերադարձնում է սկզբնական վիճակին։
-- =====================================================
DROP DATABASE IF EXISTS yerevan_food;
CREATE DATABASE yerevan_food CHARACTER SET utf8mb4;
USE yerevan_food;
-- Տարբերակ 1

CREATE TABLE restaurants (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  cuisine VARCHAR(30),
  district VARCHAR(30)
);

CREATE TABLE customers (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  district VARCHAR(30),
  phone VARCHAR(20),
  registered_at DATE
);

CREATE TABLE couriers (
  id INT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  vehicle VARCHAR(20)
);

CREATE TABLE orders (
  id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  courier_id INT NULL,
  order_date DATETIME,
  total_amd INT,
  status VARCHAR(20),
  rating TINYINT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
  FOREIGN KEY (courier_id) REFERENCES couriers(id)
);

CREATE TABLE order_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT,
  action VARCHAR(20),
  created_at DATETIME
);

INSERT INTO restaurants VALUES
(1, 'Lavash', 'armenian', 'Kentron'),
(2, 'Pizza Ola', 'italian', 'Arabkir'),
(3, 'Tumanyan Shaurma', 'fast food', 'Kentron'),
(4, 'Sushi Yerevan', 'japanese', 'Arabkir'),
(5, 'Dolma House', 'armenian', 'Nor Nork'),
(6, 'Burger Station', 'fast food', 'Malatia');

INSERT INTO customers VALUES
(1, 'Ani Hakobyan', 'Kentron', '+374 96 514 974', '2026-05-21'),
(2, 'Aram Petrosyan', 'Davtashen', '+374 92 905 228', '2026-08-27'),
(3, 'Karen Manukyan', 'Ajapnyak', '+374 99 430 802', '2026-06-05'),
(4, 'Lusine Khachatryan', 'Ajapnyak', '+374 98 769 791', '2026-06-09'),
(5, 'Gevorg Arakelyan', 'Malatia', '+374 94 002 628', '2026-01-30'),
(6, 'Meri Baghdasaryan', 'Kentron', '+374 95 836 100', '2026-05-05'),
(7, 'Hasmik Movsisyan', 'Kentron', '+374 98 695 321', '2026-03-04'),
(8, 'Erik Mirzoyan', 'Malatia', '+374 95 356 951', '2026-04-11'),
(9, 'Zara Tadevosyan', 'Shengavit', '+374 97 763 525', '2026-06-22'),
(10, 'Mher Avagyan', 'Kentron', '+374 96 091 570', '2026-05-27'),
(11, 'Astghik Amiryan', 'Nor Nork', '+374 95 468 144', '2026-08-22'),
(12, 'Robert Babayan', 'Davtashen', '+374 95 025 868', '2026-07-10'),
(13, 'Milena Sedrakyan', 'Nor Nork', '+374 96 472 432', '2026-02-02'),
(14, 'Samvel Danielyan', 'Malatia', '+374 99 510 888', '2026-02-08'),
(15, 'Tatev Hayrapetyan', 'Malatia', '+374 99 821 768', '2026-08-19'),
(16, 'Armen Gasparyan', 'Ajapnyak', '+374 98 407 938', '2026-05-24'),
(17, 'Siranush Zakaryan', 'Nor Nork', '+374 97 577 948', '2026-05-12'),
(18, 'Edgar Aleksanyan', 'Ajapnyak', '+374 99 824 025', '2026-06-06'),
(19, 'Inna Sukiasyan', 'Arabkir', '+374 93 837 050', '2026-09-13'),
(20, 'Kristine Barseghyan', 'Davtashen', '+374 99 908 686', '2026-02-05'),
(21, 'Garik Nazaryan', 'Davtashen', '+374 97 481 145', '2026-05-13'),
(22, 'Nare Sahakyan', 'Arabkir', '+374 92 641 717', '2026-05-06'),
(23, 'Arsen Melkonyan', 'Davtashen', '+374 98 731 951', '2026-09-12'),
(24, 'Elen Galstyan', 'Ajapnyak', '+374 95 573 411', '2026-06-30'),
(25, 'Levon Abrahamyan', 'Nor Nork', '+374 99 818 662', '2026-05-18'),
(26, 'Mane Asatryan', 'Davtashen', '+374 98 824 905', '2026-04-22'),
(27, 'Gayane Martirosyan', 'Malatia', '+374 94 301 851', '2026-03-19'),
(28, 'Vahe Hovhannisyan', 'Kentron', '+374 91 153 671', '2026-08-23'),
(29, 'Anahit Ghazaryan', 'Ajapnyak', '+374 98 822 535', '2026-09-04'),
(30, 'Artur Simonyan', 'Malatia', '+374 96 943 204', '2026-03-17');

INSERT INTO couriers VALUES
(1, 'Davit Mkrtchyan', 'bike'),
(2, 'Ani Hakobyan', 'scooter'),
(3, 'Hayk Karapetyan', 'car'),
(4, 'Sona Vardanyan', 'bike'),
(5, 'Tigran Harutyunyan', 'car'),
(6, 'Aram Petrosyan', 'scooter'),
(7, 'Mariam Grigoryan', 'bike'),
(8, 'Vardan Stepanyan', 'car');

INSERT INTO orders VALUES
(1, 11, 2, 2, '2026-10-01 10:48:00', 5500, 'delivered', 5),
(2, 12, 1, 1, '2026-10-01 11:24:00', 3800, 'delivered', 3),
(3, 30, 6, 3, '2026-10-01 14:47:00', 3400, 'cancelled', NULL),
(4, 8, 2, 1, '2026-10-02 16:37:00', 11600, 'delivered', 5),
(5, 23, 3, 1, '2026-10-02 16:37:00', 7800, 'cancelled', NULL),
(6, 17, 2, 2, '2026-10-02 17:15:00', 13400, 'delivered', 4),
(7, 8, 2, 6, '2026-10-02 18:08:00', 15500, 'delivered', 4),
(8, 1, 6, 5, '2026-10-02 21:02:00', 10500, 'delivered', 4),
(9, 12, 6, 6, '2026-10-03 13:58:00', 3100, 'delivered', NULL),
(10, 14, 2, 3, '2026-10-03 21:39:00', 10100, 'delivered', NULL),
(11, 15, 4, 3, '2026-10-06 10:43:00', 13300, 'delivered', 1),
(12, 11, 2, 6, '2026-10-06 13:39:00', 12500, 'delivered', 5),
(13, 10, 2, 1, '2026-10-06 16:42:00', 5900, 'delivered', 3),
(14, 21, 4, 3, '2026-10-07 11:13:00', 5600, 'delivered', 5),
(15, 23, 1, 3, '2026-10-08 19:15:00', 7500, 'delivered', 5),
(16, 21, 4, 3, '2026-10-09 10:52:00', 4700, 'delivered', 2),
(17, 3, 2, 1, '2026-10-09 12:42:00', 12400, 'delivered', 5),
(18, 7, 4, 6, '2026-10-09 13:34:00', 17300, 'delivered', 5),
(19, 16, 6, 1, '2026-10-09 16:12:00', 2700, 'delivered', 3),
(20, 25, 1, 5, '2026-10-09 16:28:00', 15500, 'delivered', 4),
(21, 3, 4, 6, '2026-10-09 17:18:00', 10600, 'delivered', 1),
(22, 18, 3, 2, '2026-10-09 18:43:00', 11800, 'delivered', 2),
(23, 10, 3, 6, '2026-10-09 19:41:00', 5400, 'delivered', 1),
(24, 23, 5, 3, '2026-10-09 19:55:00', 8700, 'delivered', 2),
(25, 6, 6, 7, '2026-10-09 21:27:00', 12600, 'delivered', 4),
(26, 15, 3, 5, '2026-10-10 10:47:00', 5900, 'delivered', 4),
(27, 20, 4, 6, '2026-10-11 16:34:00', 14300, 'delivered', NULL),
(28, 17, 2, 1, '2026-10-11 20:26:00', 14900, 'delivered', 2),
(29, 19, 5, 1, '2026-10-12 10:17:00', 8900, 'delivered', NULL),
(30, 1, 4, 2, '2026-10-12 13:41:00', 7300, 'delivered', 2),
(31, 21, 3, 5, '2026-10-12 16:37:00', 13600, 'delivered', 4),
(32, 20, 6, 4, '2026-10-12 16:57:00', 5800, 'delivered', 3),
(33, 14, 4, 3, '2026-10-12 17:39:00', 14600, 'delivered', 1),
(34, 10, 1, 1, '2026-10-12 20:40:00', 15400, 'delivered', 4),
(35, 17, 6, 1, '2026-10-13 17:45:00', 3000, 'delivered', NULL),
(36, 25, 1, 7, '2026-10-14 22:15:00', 12000, 'delivered', 5),
(37, 23, 6, 4, '2026-10-15 10:22:00', 17200, 'delivered', 5),
(38, 30, 4, 3, '2026-10-16 12:28:00', 5000, 'delivered', 3),
(39, 14, 4, 2, '2026-10-16 15:45:00', 8700, 'delivered', 5),
(40, 15, 6, 4, '2026-10-16 16:14:00', 7800, 'delivered', 4),
(41, 15, 1, 3, '2026-10-16 17:52:00', 16300, 'delivered', 5),
(42, 16, 4, 2, '2026-10-16 19:11:00', 7300, 'delivered', 3),
(43, 2, 1, 6, '2026-10-16 20:23:00', 13100, 'delivered', 5),
(44, 17, 6, 5, '2026-10-17 13:52:00', 12900, 'delivered', 4),
(45, 3, 2, 1, '2026-10-17 17:59:00', 13300, 'delivered', 2),
(46, 1, 3, 3, '2026-10-17 21:32:00', 15000, 'cancelled', NULL),
(47, 10, 6, 3, '2026-10-20 16:14:00', 16100, 'delivered', 3),
(48, 7, 4, 2, '2026-10-20 20:47:00', 16800, 'delivered', 4),
(49, 21, 6, 1, '2026-10-21 17:06:00', 4300, 'delivered', 5),
(50, 14, 1, 4, '2026-10-22 21:51:00', 12400, 'delivered', 3),
(51, 7, 5, 5, '2026-10-22 22:31:00', 6900, 'delivered', 4),
(52, 7, 5, 7, '2026-10-23 12:04:00', 17600, 'delivered', 4),
(53, 9, 4, 2, '2026-10-23 15:38:00', 9000, 'delivered', 5),
(54, 13, 3, 1, '2026-10-23 22:50:00', 12900, 'delivered', 3),
(55, 23, 1, 3, '2026-10-24 16:29:00', 17900, 'delivered', NULL),
(56, 3, 5, 5, '2026-10-24 16:48:00', 2600, 'delivered', 4),
(57, 4, 1, 1, '2026-10-27 10:03:00', 8500, 'delivered', NULL),
(58, 6, 6, 1, '2026-10-27 18:50:00', 7100, 'delivered', 2),
(59, 8, 4, 2, '2026-10-27 20:39:00', 16400, 'delivered', 2),
(60, 20, 1, 1, '2026-10-29 10:05:00', 14000, 'delivered', 4),
(61, 10, 5, 3, '2026-10-30 11:43:00', 16200, 'delivered', 4),
(62, 10, 5, 2, '2026-10-30 15:34:00', 16000, 'delivered', 2),
(63, 9, 6, 4, '2026-10-30 16:56:00', 5100, 'delivered', 4),
(64, 9, 3, 4, '2026-10-30 17:02:00', 9900, 'delivered', 4),
(65, 21, 3, 4, '2026-10-30 18:55:00', 8700, 'cancelled', NULL),
(66, 25, 6, 3, '2026-10-30 19:24:00', 5200, 'delivered', 2),
(67, 11, 5, 2, '2026-10-30 19:30:00', 3000, 'delivered', NULL),
(68, 11, 1, 2, '2026-10-31 10:03:00', 11500, 'delivered', 5),
(69, 25, 6, 4, '2026-10-31 17:40:00', 6200, 'delivered', 2),
(70, 14, 6, 5, '2026-11-02 17:28:00', 16000, 'delivered', 4),
(71, 15, 3, 2, '2026-11-03 11:36:00', 8000, 'delivered', 4),
(72, 4, 1, 1, '2026-11-03 17:28:00', 15900, 'delivered', 2),
(73, 6, 2, 4, '2026-11-04 11:44:00', 14300, 'delivered', 4),
(74, 13, 3, 4, '2026-11-05 12:17:00', 12600, 'delivered', NULL),
(75, 15, 1, 1, '2026-11-05 20:58:00', 9900, 'delivered', 4),
(76, 11, 4, 6, '2026-11-06 16:23:00', 2700, 'delivered', 4),
(77, 1, 5, 2, '2026-11-06 16:45:00', 17500, 'delivered', 4),
(78, 23, 4, 1, '2026-11-06 17:40:00', 12700, 'delivered', NULL),
(79, 7, 4, 7, '2026-11-06 18:12:00', 4900, 'delivered', 5),
(80, 6, 4, 6, '2026-11-06 18:38:00', 12900, 'delivered', 4),
(81, 13, 6, NULL, '2026-11-06 19:37:00', 8700, 'cancelled', NULL),
(82, 8, 3, 3, '2026-11-07 10:41:00', 8500, 'delivered', NULL),
(83, 4, 2, 4, '2026-11-08 10:30:00', 14600, 'delivered', 5),
(84, 10, 5, 7, '2026-11-09 15:09:00', 7100, 'delivered', NULL),
(85, 18, 5, 1, '2026-11-09 15:29:00', 8400, 'delivered', 4),
(86, 5, 1, NULL, '2026-11-09 20:40:00', 11000, 'cancelled', NULL),
(87, 13, 1, 6, '2026-11-10 11:11:00', 7300, 'delivered', 5),
(88, 22, 6, 2, '2026-11-10 19:03:00', 16800, 'delivered', 5),
(89, 9, 5, 6, '2026-11-10 22:27:00', 6200, 'delivered', 3),
(90, 3, 4, 5, '2026-11-13 17:34:00', 9100, 'cancelled', NULL),
(91, 16, 3, 2, '2026-11-13 18:49:00', 14800, 'delivered', 5),
(92, 12, 4, 1, '2026-11-13 22:59:00', 16400, 'delivered', 5),
(93, 9, 4, 6, '2026-11-14 10:31:00', 8100, 'cancelled', NULL),
(94, 3, 1, NULL, '2026-11-14 19:26:00', 3200, 'cancelled', NULL),
(95, 22, 5, 1, '2026-11-15 14:35:00', 7900, 'delivered', 5),
(96, 18, 6, 1, '2026-11-16 14:08:00', 5000, 'delivered', 1),
(97, 25, 5, 4, '2026-11-17 17:33:00', 6300, 'delivered', 4),
(98, 17, 2, 5, '2026-11-18 14:41:00', 8700, 'cancelled', NULL),
(99, 20, 6, 2, '2026-11-19 16:55:00', 17300, 'delivered', NULL),
(100, 3, 4, 7, '2026-11-20 10:45:00', 9100, 'delivered', 4),
(101, 15, 6, 4, '2026-11-20 11:37:00', 12400, 'delivered', NULL),
(102, 7, 4, 2, '2026-11-20 20:15:00', 48900, 'delivered', 5),
(103, 9, 5, 2, '2026-11-21 22:42:00', 4000, 'delivered', 1),
(104, 4, 5, 3, '2026-11-22 13:55:00', 14900, 'delivered', 4),
(105, 2, 2, 4, '2026-11-23 12:39:00', 8300, 'cancelled', NULL),
(106, 10, 3, 3, '2026-11-23 15:45:00', 7300, 'cancelled', NULL),
(107, 2, 1, 3, '2026-11-23 18:40:00', 7200, 'delivered', 5),
(108, 21, 5, 1, '2026-11-24 21:02:00', 14600, 'cancelled', NULL),
(109, 15, 3, 7, '2026-11-24 22:18:00', 13800, 'delivered', 5),
(110, 11, 5, 2, '2026-11-25 11:07:00', 8800, 'cancelled', NULL),
(111, 19, 1, 5, '2026-11-26 16:31:00', 11100, 'delivered', 1),
(112, 3, 5, 6, '2026-11-27 17:28:00', 6500, 'delivered', NULL),
(113, 1, 3, 7, '2026-11-27 19:27:00', 16100, 'delivered', 4),
(114, 12, 3, 6, '2026-11-28 10:30:00', 12400, 'delivered', 5),
(115, 24, 2, 3, '2026-11-28 15:54:00', 16800, 'delivered', 5);
