Port Alder Trade, Homes and Power Records: what is in this folder

These files were copied from the systems that made them. Nobody has tidied them. All clocks are city time, which the city also uses as UTC, with no summer change.

registers/      kept by the licence and property offices
  licences.dat, licences_layout.txt   one line for each shop, cafe, grocery, pharmacy and restaurant, with the layout
  licence_changes.txt                 applications, surrenders and declared rents, as they were entered
  visit_notes.tsv                     what our officers typed after a visit
  high_street_office.mbox             letters from traders
  property_roll.xml                   homes and premises we hold a record for. It is not the whole city
  streets.txt                         each street belongs to one ward; ward codes and names

tills/
  journal_rolls/           cafes on the paper roll system, scanned to text, one file for each till
  tablet_export/           shops on tablet tills. Files are by the month received, not the month of sale. devices.json lists the tills
  grocery_backoffice.sqlite    three grocery banners that share one back office
  Receipts are a sample drawn by customer. We kept everything bought on about 1,500 Penny Cards at these tills, and a slice of the sales made without one.
  In all that is about 1 receipt in 12 for cafes, 1 in 6 for tablets and 1 in 28 for groceries. The end-of-day count is for every sale.
  Penny Card is one card for all shops. Its number is 704, then five digits, then a check digit. Tablets keep only the five digits.

restaurants/
  venues.csv, menus/       menus as printed, one file for each printing
  orders/                  kitchen pass printer log, about 1 order in 7; EOD lines count every order
      venue|check|date|time|channel|table or ward|covers|minutes to the pass (+ minutes on the road)|server|dishes|totals|#note
      TL food and drink, SC service charge, TP tip

lettings/       pages saved from three websites. A ~date in the name is an earlier save of the same page
electricity/
  meter_register.txt       tariffs: D1 standard, D2 pay in advance, D3 night rate, C1 business
  headend_YYYYMM.log.gz    DAY lines: meter, day, 24 hourly readings in hundredths of a kWh from midnight, register R in the same unit. A dash is no reading. LAST_GASP is a meter that lost supply.
                           FEEDER lines: kWh sent out in a day to the meters listed on that feeder
