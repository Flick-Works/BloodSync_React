// Clean launch seed data (4 demo Blood Banks & Hospitals)
export const SEED_CENTERS = [
    {
        "id":  1,
        "name":  "Ahmedabad Red Cross Blood Centre",
        "email":  "bank@bloodsync.com",
        "phone":  "+917926578940",
        "role":  "bank",
        "city":  "Ahmedabad",
        "address":  "Paldi, Ahmedabad",
        "latitude":  23.012,
        "longitude":  72.5625,
        "stock":  {
                      "O+":  12,
                      "A+":  12,
                      "B+":  12,
                      "AB+":  12,
                      "O-":  12,
                      "A-":  12,
                      "B-":  12,
                      "AB-":  12
                  }
    },
    {
        "id":  2,
        "name":  "Civil Hospital Regional Blood Center",
        "email":  "hospital@bloodsync.com",
        "phone":  "+917922683721",
        "role":  "hospital",
        "city":  "Ahmedabad",
        "address":  "Asarwa, Ahmedabad",
        "latitude":  23.05312,
        "longitude":  72.58554,
        "stock":  {
                      "O+":  25,
                      "A+":  16,
                      "B+":  20,
                      "AB+":  16,
                      "O-":  12,
                      "A-":  24,
                      "B-":  23,
                      "AB-":  11
                  }
    },
    {
        "id":  7,
        "name":  "Surat Rakt Daan Kendra \u0026 Research Centre",
        "email":  "surat@bloodsync.com",
        "phone":  "+912612325555",
        "role":  "bank",
        "city":  "Surat",
        "address":  "Khatodara, Surat",
        "latitude":  21.1702,
        "longitude":  72.8311,
        "stock":  {
                      "O+":  24,
                      "A+":  22,
                      "B+":  17,
                      "AB+":  23,
                      "O-":  12,
                      "A-":  12,
                      "B-":  15,
                      "AB-":  17
                  }
    },
    {
        "id":  9,
        "name":  "Baroda Citizen Blood Bank",
        "email":  "baroda@bloodsync.com",
        "phone":  "+912652361234",
        "role":  "bank",
        "city":  "Vadodara",
        "address":  "Sayajigunj, Vadodara",
        "latitude":  22.3072,
        "longitude":  73.1812,
        "stock":  {
                      "O+":  15,
                      "A+":  20,
                      "B+":  12,
                      "AB+":  13,
                      "O-":  10,
                      "A-":  24,
                      "B-":  22,
                      "AB-":  25
                  }
    }
];

export const SEED_CITIES = [...new Set(SEED_CENTERS.map((c) => c.city))].sort();
