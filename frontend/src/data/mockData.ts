import type { CategoryInfo, Product, Order, InventoryItem, Supplier, Invoice, ReportMetric } from '../types';

export const MOCK_DISCLAIMER_MESSAGE = 
  "Phase 1 Demo Mode: Using simulated in-memory mock data. No real payments, database transactions, or live orders are executed.";

export const CATEGORIES_LIST: CategoryInfo[] = [
  {
    id: 'writing-instruments',
    label: 'Writing Instruments',
    description: 'Ball pens, gel pens, marker pens, highlighters, pencils, and leads',
    iconName: 'PenTool',
    itemCount: 17,
    popularBrands: ['Pentonic', 'Hauser XO', 'Mayur', 'Apsara'],
  },
  {
    id: 'art-craft',
    label: 'Art & Craft',
    description: 'Sketch pens, oil pastels, crayons, colour pencils, stickers, and craft items',
    iconName: 'Palette',
    itemCount: 12,
    popularBrands: ['DOMS', 'Rangeela', 'Maa Tarini'],
  },
  {
    id: 'adhesives-tapes',
    label: 'Adhesives & Tapes',
    description: 'Fevicol, Fevistick, Fevikwik, self-adhesive tapes, and double-sided tapes',
    iconName: 'Paperclip',
    itemCount: 11,
    popularBrands: ['Fevicol', 'Fevistick', 'Fevikwik'],
  },
  {
    id: 'office-supplies',
    label: 'Office Supplies',
    description: 'Staplers, staple pins, punch machines, scissors, cutters, and blades',
    iconName: 'Briefcase',
    itemCount: 10,
    popularBrands: ['Ikon', 'Kangaro', 'Maa Tarini'],
  },
  {
    id: 'school-supplies',
    label: 'School Supplies',
    description: 'Sharpeners, erasers, scales, exam pads, maps, and slate pencils',
    iconName: 'GraduationCap',
    itemCount: 10,
    popularBrands: ['Apsara', 'DOMS', 'Tiger'],
  },
  {
    id: 'paper-products',
    label: 'Paper Products',
    description: 'Photo papers, colour paper bundles, book rolls, and envelopes',
    iconName: 'BookOpen',
    itemCount: 10,
    popularBrands: ['Maa Tarini'],
  },
  {
    id: 'files-folders',
    label: 'Files & Folders',
    description: 'Sheet protectors, stick files, button bags, button files, and cobra files',
    iconName: 'Briefcase',
    itemCount: 5,
    popularBrands: ['Maa Tarini'],
  },
  {
    id: 'school-accessories',
    label: 'School Accessories',
    description: 'Pouches, ID card holders, locks, yo-yo clips, and lanyards',
    iconName: 'GraduationCap',
    itemCount: 5,
    popularBrands: ['Maa Tarini'],
  },
  {
    id: 'lamination-supplies',
    label: 'Lamination Supplies',
    description: 'ID card, Aadhaar card, and A4 thermal lamination pouches',
    iconName: 'Paperclip',
    itemCount: 3,
    popularBrands: ['Maa Tarini'],
  },
  {
    id: 'notebooks-registers',
    label: 'Notebooks & Registers',
    description: 'Classmate books and school exercise notebooks',
    iconName: 'BookOpen',
    itemCount: 2,
    popularBrands: ['Classmate'],
  },
  {
    id: 'accessories',
    label: 'Accessories',
    description: 'Utility masks and everyday stationery accessories',
    iconName: 'Paperclip',
    itemCount: 1,
    popularBrands: ['Maa Tarini'],
  },
  {
    id: 'notebooks',
    label: 'Notebooks & Diaries',
    description: 'Spiral journals, long notebooks, graph pads, and executive diaries',
    iconName: 'BookOpen',
    itemCount: 2,
    popularBrands: ['Classmate', 'Navneet Youva'],
  },
  {
    id: 'pens',
    label: 'Pens & Inks',
    description: 'Fountain pens, smooth rollerballs, and gel pens',
    iconName: 'PenTool',
    itemCount: 2,
    popularBrands: ['Parker', 'Pilot'],
  },
  {
    id: 'pencils',
    label: 'Pencils & Sharpeners',
    description: 'Graphite grading pencils and drafting sets',
    iconName: 'Pencil',
    itemCount: 1,
    popularBrands: ['Faber-Castell'],
  },
  {
    id: 'art-supplies',
    label: 'Art & Craft Essentials',
    description: 'Watercolour paper and brush pens',
    iconName: 'Palette',
    itemCount: 2,
    popularBrands: ['Brustro', 'Camlin Artists'],
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Classmate Pulse 6-Subject Spiral Notebook (300 Pages)',
    slug: 'classmate-pulse-6-subject-spiral-notebook',
    category: 'notebooks',
    brand: 'Classmate',
    price: 185,
    originalPrice: 210,
    rating: 4.8,
    reviewCount: 340,
    stock: 75,
    lowStockThreshold: 15,
    sku: 'NB-CLS-01',
    hsnCode: '4820',
    gstRate: 12,
    description: 'High-quality 70 GSM elemental chlorine-free paper designed for college students and professionals with color-coded subject dividers.',
    features: [
      '6 distinct subject sections with movable poly tabs',
      '70 GSM bright white, smooth smudge-resistant paper',
      'Micro-perforated sheets for clean tearing',
      'Sturdy waterproof polypropylene front and back covers'
    ],
    specifications: {
      'Pages': '300 pages (150 sheets)',
      'Ruling': 'Single Line Ruled',
      'Binding': 'Double wire spiral binding',
      'Dimensions': '24.0 cm x 18.0 cm',
      'Paper Weight': '70 GSM'
    },
    images: [
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: true,
    reviews: [
      {
        id: 'rev-1',
        author: 'Arjun Menon (Engineering Student)',
        rating: 5,
        date: '2026-09-12',
        comment: 'Best notebook for semester note-taking. Gel pen does not bleed through the pages.',
        verifiedPurchase: true
      },
      {
        id: 'rev-2',
        author: 'Sunita Rao',
        rating: 4,
        date: '2026-08-28',
        comment: 'Durable binding, withstands rough backpack handling.',
        verifiedPurchase: true
      }
    ]
  },
  {
    id: 'prod-2',
    name: 'Parker Frontier Matte Black Fountain Pen (Gold Trim, Medium Nib)',
    slug: 'parker-frontier-matte-black-fountain-pen',
    category: 'pens',
    brand: 'Parker',
    price: 890,
    originalPrice: 999,
    rating: 4.9,
    reviewCount: 182,
    stock: 18,
    lowStockThreshold: 5,
    sku: 'PEN-PKR-02',
    hsnCode: '9608',
    gstRate: 18,
    description: 'Timeless luxury fountain pen featuring an ergonomic matte epoxy resin body, stainless steel gold-plated nib, and included piston converter for bottled ink.',
    features: [
      'Gold plated stainless steel medium nib with smooth ink flow',
      'Matte black anti-scratch metal body with gold trim clip',
      'Includes refillable piston converter + 1 blue Quink cartridge',
      'Presented in a premium Parker gift box'
    ],
    specifications: {
      'Nib Size': 'Medium (M)',
      'Ink Color': 'Blue (Cartridge included)',
      'Body Material': 'Epoxy Resin & Brass',
      'Warranty': '2 Years Manufacturer Warranty'
    },
    images: [
      'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1585336261026-7f4153b3d4f1?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: true,
    reviews: [
      {
        id: 'rev-3',
        author: 'Vikramaditya S.',
        rating: 5,
        date: '2026-10-02',
        comment: 'The gold nib glides effortlessly on bond paper. A great gift for executives.',
        verifiedPurchase: true
      }
    ]
  },
  {
    id: 'prod-3',
    name: 'Pilot V7 Hi-Tecpoint 0.7mm Rollerball Pen - Pack of 3 (Blue, Black, Red)',
    slug: 'pilot-v7-hitecpoint-pack-of-3',
    category: 'pens',
    brand: 'Pilot',
    price: 240,
    originalPrice: 270,
    rating: 4.7,
    reviewCount: 420,
    stock: 120,
    lowStockThreshold: 20,
    sku: 'PEN-PLT-03',
    hsnCode: '9608',
    gstRate: 18,
    description: 'Japan multi-groove ink feed system ensures smooth and consistent writing until the very last drop without skipping or blotching.',
    features: [
      '0.7mm tungsten carbide ball tip for crisp 0.4mm line width',
      'Pure liquid ink with visible ink reservoir window',
      'Aircraft safe pressure balance technology prevents leakage',
      'Snap-on cap with sturdy stainless steel pocket clip'
    ],
    specifications: {
      'Tip Size': '0.7mm Fine',
      'Pack Contents': '1 Blue, 1 Black, 1 Red pen',
      'Ink Type': 'Liquid Ink',
      'Country of Origin': 'Japan / Assembled in India'
    },
    images: [
      'https://images.unsplash.com/photo-1569683795645-b62e50fbf103?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: false,
    isBestSeller: true,
  },
  {
    id: 'prod-4',
    name: 'Faber-Castell 9000 Drawing Pencil Tin Set (12 Graphite Grades 8B - 2H)',
    slug: 'faber-castell-9000-drawing-pencil-set',
    category: 'pencils',
    brand: 'Faber-Castell',
    price: 650,
    originalPrice: 720,
    rating: 4.9,
    reviewCount: 95,
    stock: 24,
    lowStockThreshold: 6,
    sku: 'PCL-FC-04',
    hsnCode: '9609',
    gstRate: 12,
    description: 'The iconic Castell 9000 launched in 1905, preferred by artists, illustrators and architects worldwide for finely graded tonal transitions.',
    features: [
      '12 finely graded pencils: 8B, 7B, 6B, 5B, 4B, 3B, 2B, B, HB, F, H, 2H',
      'SV (Secural Bonding) lead prevents breakage during sharpening',
      'Environmentally friendly water-based varnish finish',
      'Packaged in an embossed collectible metal tin'
    ],
    specifications: {
      'Grade Range': '8B through 2H',
      'Lead Quality': 'Finely ground graphite & clay',
      'Packaging': 'Metal embossed tin box',
      'Usage': 'Drafting, Fine Art, Technical Drawing'
    },
    images: [
      'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: false,
  },
  {
    id: 'prod-5',
    name: 'Doms Mathematical Drawing & Geometry Box (Self-Centering Compass)',
    slug: 'doms-mathematical-drawing-geometry-box',
    category: 'school-supplies',
    brand: 'Doms',
    price: 145,
    originalPrice: 160,
    rating: 4.6,
    reviewCount: 215,
    stock: 90,
    lowStockThreshold: 15,
    sku: 'SCH-DMS-05',
    hsnCode: '9017',
    gstRate: 12,
    description: 'Precision engineered mathematical instruments crafted with clear transparent virgin plastic and rust-resistant zinc compass arms.',
    features: [
      'Patented self-centering geared compass mechanism',
      'Specially designed clear plastic scale with millimeter markings',
      'Divider with safety point guards for student use',
      'Includes 0.5mm lead mechanical pencil and mini eraser'
    ],
    specifications: {
      'Components': 'Compass, Divider, 15cm Ruler, 45° Set Square, 60° Set Square, Protractor, Stencil',
      'Case Material': 'Durable rust-proof tin case',
      'Recommended For': 'Class 5 to 12 School Students'
    },
    images: [
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: false,
    isBestSeller: true,
  },
  {
    id: 'prod-6',
    name: 'Kangaro HD-10 Heavy Duty Metal Desk Stapler with 2000 Pins',
    slug: 'kangaro-hd10-desk-stapler-with-pins',
    category: 'office-supplies',
    brand: 'Kangaro',
    price: 175,
    originalPrice: 195,
    rating: 4.8,
    reviewCount: 310,
    stock: 65,
    lowStockThreshold: 10,
    sku: 'OFF-KNG-06',
    hsnCode: '8205',
    gstRate: 18,
    description: 'The standard of Indian offices for decades. Rugged all-steel construction with built-in staple remover and reload indicator.',
    features: [
      'Capacity: Staples up to 20 sheets of 75 GSM paper effortlessly',
      'Built-in rear staple remover tool',
      'Dual stapling modes: permanent clinch or temporary pin',
      'Includes 2 boxes of Kangaro No. 10 staples (2000 pins total)'
    ],
    specifications: {
      'Staple Type': 'No. 10',
      'Throat Depth': '52 mm',
      'Sheet Capacity': '20 Sheets',
      'Body': 'Heavy gauge steel with ABS handle cap'
    },
    images: [
      'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: true,
  },
  {
    id: 'prod-7',
    name: 'Brustro Artists Watercolour Paper Pad - 300 GSM Cold Pressed (A4, 20 Sheets)',
    slug: 'brustro-artists-watercolour-pad-300gsm-a4',
    category: 'art-supplies',
    brand: 'Brustro',
    price: 430,
    originalPrice: 495,
    rating: 4.9,
    reviewCount: 164,
    stock: 42,
    lowStockThreshold: 8,
    sku: 'ART-BRS-07',
    hsnCode: '4802',
    gstRate: 12,
    description: '100% cellulose professional cold-pressed textured watercolour paper. Acid-free and internally sized to ensure vibrant pigment retention.',
    features: [
      'Substantial 300 GSM weight resists buckling and cockling with wet washes',
      'Cold pressed slight tooth texture suitable for watercolour, gouache, and inks',
      'Acid-free and archival grade - ensures artworks never yellow over time',
      'Glued edge pad for easy sheet removal without tearing'
    ],
    specifications: {
      'Size': 'A4 (21.0 x 29.7 cm)',
      'Weight': '300 GSM',
      'Surface': 'Cold Pressed / Not Texture',
      'Sheet Count': '20 Sheets',
      'Made In': 'Netherlands / Packaged by Brustro'
    },
    images: [
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
  },
  {
    id: 'prod-8',
    name: 'Solo Polypropylene Ring Binder File Folder (2D Ring, 25mm)',
    slug: 'solo-ring-binder-file-folder-2d-25mm',
    category: 'office-supplies',
    brand: 'Solo',
    price: 160,
    originalPrice: 180,
    rating: 4.5,
    reviewCount: 92,
    stock: 55,
    lowStockThreshold: 12,
    sku: 'OFF-SLO-08',
    hsnCode: '3926',
    gstRate: 18,
    description: 'Heavy duty polypropylene presentation binder with chrome plated 2D ring mechanism and spine label pocket for systematic office filing.',
    features: [
      '2D 25mm nickel plated steel ring holds up to 160 punched sheets',
      'Clear spine pocket with interchangeable index slip',
      'Internal pocket for loose documents and business cards',
      'Tear resistant, water-repellent virgin polymer sheets'
    ],
    specifications: {
      'Sheet Size': 'FC / Foolscap & A4 Compatible',
      'Ring Capacity': '25 mm',
      'Colour': 'Royal Blue',
      'Mechanism': '2D Snap Ring'
    },
    images: [
      'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: false,
    isBestSeller: false,
  },
  {
    id: 'prod-9',
    name: 'Sakura Pigma Micron Fineliner Pen Set (6 Tip Sizes: 005 to 08, Black)',
    slug: 'sakura-pigma-micron-fineliner-set-6',
    category: 'art-supplies',
    brand: 'Sakura',
    price: 590,
    originalPrice: 650,
    rating: 4.9,
    reviewCount: 278,
    stock: 30,
    lowStockThreshold: 8,
    sku: 'ART-SKR-09',
    hsnCode: '9608',
    gstRate: 18,
    description: 'The golden standard of archival illustration pens. Pigment-based ink that is waterproof, chemical resistant, fade proof, and smear resistant.',
    features: [
      '6 precision needle nib sizes: 0.20mm (005), 0.25mm (01), 0.30mm (02), 0.35mm (03), 0.45mm (05), 0.50mm (08)',
      'Pigma pigment ink dries quickly without bleeding through fine sketch paper',
      'AP certified non-toxic with archival longevity',
      'Ideal for manga, zentangle, botanical sketching, and technical blueprints'
    ],
    specifications: {
      'Ink Color': 'Deep Archival Black',
      'Sizes Included': '005, 01, 02, 03, 05, 08',
      'Country of Origin': 'Japan',
      'Nib Type': 'Polyacetal needle tip'
    },
    images: [
      'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: true,
  },
  {
    id: 'prod-10',
    name: 'Assorted Steel Binder Clips & Push Pins Organizer Jar (100 Pieces)',
    slug: 'steel-binder-clips-push-pins-organizer-jar',
    category: 'accessories',
    brand: 'Oddy',
    price: 195,
    originalPrice: 220,
    rating: 4.7,
    reviewCount: 145,
    stock: 80,
    lowStockThreshold: 15,
    sku: 'ACC-ODY-10',
    hsnCode: '8305',
    gstRate: 18,
    description: 'Handy multi-compartment circular desk jar filled with assorted color binder clips, paper clips, and map push pins for desktop productivity.',
    features: [
      'Includes 15mm & 19mm foldback binder clips',
      'Vinyl coated rust-free colored paper clips',
      'Plastic head bulletin board push pins',
      'Re-usable 4-compartment rotary organizer jar'
    ],
    specifications: {
      'Total Count': '100 Assorted Pieces',
      'Material': 'Tempered Spring Steel & Plastic',
      'Usage': 'Document bundling, cork boards, craft'
    },
    images: [
      'https://images.unsplash.com/photo-1595152772835-219674b2a8a6?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: false,
    isBestSeller: false,
  },
  {
    id: 'prod-11',
    name: 'Navneet Youva Soft Bound Long Book (Single Line, 172 Pages, Pack of 6)',
    slug: 'navneet-youva-soft-bound-long-book-pack-of-6',
    category: 'notebooks',
    brand: 'Navneet Youva',
    price: 360,
    originalPrice: 420,
    rating: 4.6,
    reviewCount: 380,
    stock: 110,
    lowStockThreshold: 25,
    sku: 'NB-NVN-11',
    hsnCode: '4820',
    gstRate: 12,
    description: 'School curriculum standard long books with laminated glossy covers and high whiteness paper for homework, assignments and class notes.',
    features: [
      'Value pack of 6 assorted bright cover designs',
      'Center-stapled binding with rounded corners for student safety',
      'Dedicated index page and periodic table reference chart',
      'Eco-friendly FSC certified paper'
    ],
    specifications: {
      'Size': '31.0 cm x 19.5 cm (Long Book)',
      'Pages Per Book': '172 Pages',
      'Pack Size': '6 Notebooks',
      'Paper GSM': '64 GSM'
    },
    images: [
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: false,
    isBestSeller: true,
  },
  {
    id: 'prod-12',
    name: 'Staedtler Mars Lumograph Black Artists Charcoal Pencil Set (6 Grades)',
    slug: 'staedtler-mars-lumograph-black-charcoal-set',
    category: 'pencils',
    brand: 'Staedtler',
    price: 780,
    originalPrice: 850,
    rating: 4.9,
    reviewCount: 88,
    stock: 15,
    lowStockThreshold: 5,
    sku: 'PCL-STD-12',
    hsnCode: '9609',
    gstRate: 12,
    description: 'High proportion of carbon for deep, intense jet black results. Ideal for expressive sketching, life drawing, and dramatic shading.',
    features: [
      'Lead with high carbon content for matte, jet black results without shiny graphite glare',
      'Unsurpassed break-resistance through special lead formulation',
      'Lines reproduce cleanly in scanning and reprographics',
      'Wood sourced from certified PEFC sustainably managed forests'
    ],
    specifications: {
      'Grades': '8B, 6B, 4B, 2B, B, HB',
      'Lead Diameter': 'Up to 4.5mm',
      'Country of Origin': 'Germany'
    },
    images: [
      'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80'
    ],
    isFeatured: true,
    isBestSeller: false,
  }
];

export const MOCK_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    orderNumber: 'LEK-2026-1001',
    customerName: 'Rahul Sharma',
    customerEmail: 'rahul.sharma@example.in',
    customerPhone: '+91 98450 12345',
    shippingAddress: {
      fullName: 'Rahul Sharma',
      phone: '+91 98450 12345',
      street: '#42, 3rd Cross, Indiranagar',
      landmark: 'Near BDA Complex',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038'
    },
    items: [
      {
        productId: 'prod-1',
        name: 'Classmate Pulse 6-Subject Spiral Notebook (300 Pages)',
        sku: 'NB-CLS-01',
        price: 185,
        quantity: 2,
        image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=300&q=80'
      },
      {
        productId: 'prod-3',
        name: 'Pilot V7 Hi-Tecpoint 0.7mm Rollerball Pen - Pack of 3',
        sku: 'PEN-PLT-03',
        price: 240,
        quantity: 1,
        image: 'https://images.unsplash.com/photo-1569683795645-b62e50fbf103?auto=format&fit=crop&w=300&q=80'
      }
    ],
    subtotal: 610,
    tax: 85,
    shipping: 0,
    discount: 50,
    total: 645,
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    status: 'delivered',
    createdAt: '2026-10-15T11:20:00Z',
    estimatedDelivery: '2026-10-17T18:00:00Z'
  },
  {
    id: 'ord-1002',
    orderNumber: 'LEK-2026-1002',
    customerName: 'Priya Venkatesh',
    customerEmail: 'priya.v@example.in',
    customerPhone: '+91 97401 56789',
    shippingAddress: {
      fullName: 'Priya Venkatesh',
      phone: '+91 97401 56789',
      street: 'Flat 402, Shanti Nilaya, Jayanagar 4th Block',
      landmark: 'Opposite Cool Joint',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560011'
    },
    items: [
      {
        productId: 'prod-7',
        name: 'Brustro Artists Watercolour Paper Pad - 300 GSM Cold Pressed (A4)',
        sku: 'ART-BRS-07',
        price: 430,
        quantity: 1,
        image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=300&q=80'
      },
      {
        productId: 'prod-9',
        name: 'Sakura Pigma Micron Fineliner Pen Set (6 Tip Sizes)',
        sku: 'ART-SKR-09',
        price: 590,
        quantity: 1,
        image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=300&q=80'
      }
    ],
    subtotal: 1020,
    tax: 154,
    shipping: 0,
    discount: 0,
    total: 1174,
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    status: 'processing',
    createdAt: '2026-10-17T15:45:00Z',
    estimatedDelivery: '2026-10-19T18:00:00Z'
  },
  {
    id: 'ord-1003',
    orderNumber: 'LEK-2026-1003',
    customerName: 'Apex Law Associates (Office Order)',
    customerEmail: 'admin@apexlaw.co.in',
    customerPhone: '+91 98860 99881',
    shippingAddress: {
      fullName: 'Apex Law Associates',
      phone: '+91 98860 99881',
      street: 'Unit 204, Embassy Chambers, MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001'
    },
    items: [
      {
        productId: 'prod-6',
        name: 'Kangaro HD-10 Heavy Duty Metal Desk Stapler with Pins',
        sku: 'OFF-KNG-06',
        price: 175,
        quantity: 5,
        image: 'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=300&q=80'
      },
      {
        productId: 'prod-8',
        name: 'Solo Polypropylene Ring Binder File Folder',
        sku: 'OFF-SLO-08',
        price: 160,
        quantity: 10,
        image: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=300&q=80'
      }
    ],
    subtotal: 2475,
    tax: 445,
    shipping: 0,
    discount: 150,
    total: 2770,
    paymentMethod: 'cash',
    paymentStatus: 'pending',
    status: 'pending',
    createdAt: '2026-10-18T09:10:00Z',
    estimatedDelivery: '2026-10-20T17:00:00Z'
  }
];

export const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    productId: 'prod-1',
    productName: 'Classmate Pulse 6-Subject Spiral Notebook',
    sku: 'NB-CLS-01',
    category: 'notebooks',
    currentStock: 75,
    reorderLevel: 25,
    unitCost: 125,
    sellingPrice: 185,
    supplierId: 'sup-1',
    supplierName: 'ITC Stationery Division',
    lastRestocked: '2026-10-05',
    locationRack: 'Aisle 2 - Shelf B',
    status: 'in-stock'
  },
  {
    id: 'inv-2',
    productId: 'prod-2',
    productName: 'Parker Frontier Matte Black Fountain Pen',
    sku: 'PEN-PKR-02',
    category: 'pens',
    currentStock: 18,
    reorderLevel: 10,
    unitCost: 610,
    sellingPrice: 890,
    supplierId: 'sup-2',
    supplierName: 'Luxor Writing Instruments Ltd.',
    lastRestocked: '2026-09-20',
    locationRack: 'Glass Showcase 1',
    status: 'in-stock'
  },
  {
    id: 'inv-3',
    productId: 'prod-4',
    productName: 'Faber-Castell 9000 Drawing Pencil Tin Set',
    sku: 'PCL-FC-04',
    category: 'pencils',
    currentStock: 6,
    reorderLevel: 10,
    unitCost: 450,
    sellingPrice: 650,
    supplierId: 'sup-3',
    supplierName: 'Faber-Castell India Regional Depot',
    lastRestocked: '2026-08-15',
    locationRack: 'Aisle 4 - Shelf A',
    status: 'low-stock'
  },
  {
    id: 'inv-4',
    productId: 'prod-12',
    productName: 'Staedtler Mars Lumograph Black Artists Charcoal Set',
    sku: 'PCL-STD-12',
    category: 'pencils',
    currentStock: 3,
    reorderLevel: 8,
    unitCost: 550,
    sellingPrice: 780,
    supplierId: 'sup-4',
    supplierName: 'Navneet & International Stationery Importers',
    lastRestocked: '2026-07-22',
    locationRack: 'Aisle 4 - Shelf C',
    status: 'low-stock'
  },
  {
    id: 'inv-5',
    productId: 'prod-6',
    productName: 'Kangaro HD-10 Heavy Duty Desk Stapler',
    sku: 'OFF-KNG-06',
    category: 'office-supplies',
    currentStock: 65,
    reorderLevel: 20,
    unitCost: 110,
    sellingPrice: 175,
    supplierId: 'sup-5',
    supplierName: 'Kangaro Industries Regional Distributor',
    lastRestocked: '2026-09-30',
    locationRack: 'Aisle 1 - Shelf D',
    status: 'in-stock'
  }
];

export const MOCK_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'ITC Stationery & Education Division',
    contactPerson: 'Mukesh Verma (Territory Mgr)',
    email: 'mverma.dist@itc.in',
    phone: '+91 98200 45678',
    gstin: '29AAACI1681G1ZM',
    city: 'Bengaluru',
    state: 'Karnataka',
    categoriesSupplied: ['notebooks'],
    paymentTerms: 'Net 30 Days',
    activeOrdersCount: 2,
    rating: 4.8
  },
  {
    id: 'sup-2',
    name: 'Luxor Writing Instruments Ltd.',
    contactPerson: 'Sanjay Deshmukh',
    email: 'orders@luxorpen.com',
    phone: '+91 98110 33445',
    gstin: '07AAACL2289F1Z3',
    city: 'New Delhi',
    state: 'Delhi',
    categoriesSupplied: ['pens', 'accessories'],
    paymentTerms: 'Net 15 Days (2% Cash Discount)',
    activeOrdersCount: 1,
    rating: 4.6
  },
  {
    id: 'sup-3',
    name: 'Faber-Castell India Regional Depot',
    contactPerson: 'Anjali Rao',
    email: 'bangalore.depot@faber-castell.co.in',
    phone: '+91 80 2345 6789',
    gstin: '27AAACF0854P1Z4',
    city: 'Bengaluru',
    state: 'Karnataka',
    categoriesSupplied: ['pencils', 'art-supplies', 'school-supplies'],
    paymentTerms: 'Immediate / Advance for Tin Sets',
    activeOrdersCount: 3,
    rating: 4.9
  },
  {
    id: 'sup-4',
    name: 'Navneet & International Stationery Importers',
    contactPerson: 'Ketan Shah',
    email: 'ketan.shah@navneetdist.com',
    phone: '+91 98220 88776',
    gstin: '24AAACN1934Q1Z8',
    city: 'Ahmedabad',
    state: 'Gujarat',
    categoriesSupplied: ['notebooks', 'art-supplies', 'pencils'],
    paymentTerms: 'Net 45 Days',
    activeOrdersCount: 0,
    rating: 4.5
  },
  {
    id: 'sup-5',
    name: 'Kangaro Industries Regional Distributor',
    contactPerson: 'Harish Babu',
    email: 'harish@kangarosouth.in',
    phone: '+91 94480 11223',
    gstin: '29AABCK3940H1Z2',
    city: 'Bengaluru',
    state: 'Karnataka',
    categoriesSupplied: ['office-supplies', 'accessories'],
    paymentTerms: 'Net 30 Days',
    activeOrdersCount: 1,
    rating: 4.7
  }
];

export const MOCK_INVOICES: Invoice[] = [
  {
    id: 'inv-5001',
    invoiceNumber: 'INV-2026-5001',
    date: '2026-10-18T10:30:00Z',
    customerName: 'Karthik N. (Walk-in Counter)',
    customerPhone: '+91 98440 22334',
    items: [
      {
        productId: 'prod-1',
        name: 'Classmate Pulse 6-Subject Notebook',
        hsn: '4820',
        quantity: 3,
        unitPrice: 185,
        gstRate: 12,
        gstAmount: 59.46,
        totalAmount: 555
      },
      {
        productId: 'prod-3',
        name: 'Pilot V7 Rollerball Pack of 3',
        hsn: '9608',
        quantity: 1,
        unitPrice: 240,
        gstRate: 18,
        gstAmount: 36.61,
        totalAmount: 240
      }
    ],
    subtotal: 715.42,
    gstTotal: 96.07,
    discount: 16.49,
    grandTotal: 795,
    paymentMode: 'upi',
    paymentReference: 'UPI-RR-948274910283',
    cashierName: 'Gopal (Counter 1)'
  },
  {
    id: 'inv-5002',
    invoiceNumber: 'INV-2026-5002',
    date: '2026-10-18T11:15:00Z',
    customerName: 'St. Joseph High School Staff Room',
    customerPhone: '+91 80 2221 0099',
    items: [
      {
        productId: 'prod-5',
        name: 'Doms Geometry Instrument Box',
        hsn: '9017',
        quantity: 10,
        unitPrice: 145,
        gstRate: 12,
        gstAmount: 155.35,
        totalAmount: 1450
      },
      {
        productId: 'prod-6',
        name: 'Kangaro HD-10 Desk Stapler with Pins',
        hsn: '8205',
        quantity: 4,
        unitPrice: 175,
        gstRate: 18,
        gstAmount: 106.78,
        totalAmount: 700
      }
    ],
    subtotal: 1932.87,
    gstTotal: 262.13,
    discount: 45.00,
    grandTotal: 2150,
    paymentMode: 'cash',
    cashierName: 'Gopal (Counter 1)'
  }
];

export const MOCK_REPORTS: ReportMetric = {
  totalRevenue: 284500, // INR this month
  totalOrders: 642,
  lowStockItems: 5,
  activeCustomers: 1280,
  dailySales: [
    { date: '12 Oct', sales: 12400, orders: 34 },
    { date: '13 Oct', sales: 15800, orders: 42 },
    { date: '14 Oct', sales: 18900, orders: 51 },
    { date: '15 Oct', sales: 14200, orders: 38 },
    { date: '16 Oct', sales: 21500, orders: 60 },
    { date: '17 Oct', sales: 26800, orders: 74 },
    { date: '18 Oct (Today)', sales: 16450, orders: 46 }
  ],
  categoryBreakdown: [
    { category: 'Notebooks', count: 240, revenue: 84000 },
    { category: 'Pens & Inks', count: 320, revenue: 68500 },
    { category: 'Office Supplies', count: 180, revenue: 52000 },
    { category: 'Art Supplies', count: 95, revenue: 44000 },
    { category: 'Pencils & Sharpeners', count: 150, revenue: 21000 },
    { category: 'School Supplies', count: 130, revenue: 15000 }
  ],
  topSellingProducts: [
    { name: 'Classmate Pulse 6-Subject Spiral Notebook', unitsSold: 180, revenue: 33300 },
    { name: 'Pilot V7 Hi-Tecpoint 0.7mm Rollerball Pen', unitsSold: 140, revenue: 33600 },
    { name: 'Parker Frontier Fountain Pen', unitsSold: 35, revenue: 31150 },
    { name: 'Kangaro HD-10 Heavy Duty Desk Stapler', unitsSold: 85, revenue: 14875 },
    { name: 'Brustro Artists Watercolour Pad (300 GSM)', unitsSold: 32, revenue: 13760 }
  ]
};
