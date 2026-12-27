// Откуда берутся новости, цифры экономики и ставки рынка. Те же адреса стоят в файлах «Обновить данные».
window.RAW = {};
window.SOURCES = {
 "ff": "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
 "fed_rss": "https://www.federalreserve.gov/feeds/press_all.xml",
 "ecb_rss": "https://www.ecb.europa.eu/rss/press.html",
 "us_rate": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DFEDTARU",
 "us_cpi": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCNS",
 "us_jobs": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE",
 "us_gdp": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=A191RL1Q225SBEA",
 "eu_rate": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=ECBDFR",
 "eu_cpi": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CP0000EZ19M086NEST",
 "eu_jobs": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=LRHUTTTTEZM156S",
 "eu_gdp": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CLVMNACSCAB1GQEA19",
 "uk_rate": "https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=01/Jan/2024&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N",
 "uk_cpi": "https://www.ons.gov.uk/generator?format=csv&uri=/economy/inflationandpriceindices/timeseries/d7g7/mm23",
 "uk_jobs": "https://www.ons.gov.uk/generator?format=csv&uri=/employmentandlabourmarket/peoplenotinwork/unemployment/timeseries/mgsx/lms",
 "uk_gdp": "https://www.ons.gov.uk/generator?format=csv&uri=/economy/grossdomesticproductgdp/timeseries/ihyq/pn2",
 "pm_btc": "https://gamma-api.polymarket.com/public-search?q=bitcoin%20above&events_status=active&limit_per_type=20",
 "pm_gold": "https://gamma-api.polymarket.com/public-search?q=gold%20above&events_status=active&limit_per_type=20",
 "pm_spx": "https://gamma-api.polymarket.com/public-search?q=S%26P%20500%20above&events_status=active&limit_per_type=20",
 "pm_ndx": "https://gamma-api.polymarket.com/public-search?q=nasdaq%20above&events_status=active&limit_per_type=20",
 "pm_eur": "https://gamma-api.polymarket.com/public-search?q=EUR/USD%20above&events_status=active&limit_per_type=20",
 "ks_btc": "https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXBTCD&status=open&limit=1000",
 "ks_spx": "https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXINXU&status=open&limit=1000",
 "ks_ndx": "https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXNASDAQ100U&status=open&limit=1000",
 "ks_eur": "https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXEURUSDH&status=open&limit=1000",
 "ks_gold": "https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXGOLDD&status=open&limit=1000"
};
