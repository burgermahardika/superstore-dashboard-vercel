import os
from collections import defaultdict
from statistics import median
from typing import Optional

import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

app = FastAPI(title="Superstore Logistics API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

STATE_ABBREV = {
    "Alabama": "AL", "Arizona": "AZ", "Arkansas": "AR", "California": "CA",
    "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "Florida": "FL",
    "Georgia": "GA", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN",
    "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA",
    "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI",
    "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT",
    "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
    "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND",
    "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA",
    "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD",
    "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT",
    "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI",
    "Wyoming": "WY",
}


def get_connection():
    db_url = os.environ.get("SUPABASE_DB_URL", "").strip()
    if not db_url:
        raise HTTPException(
            status_code=500,
            detail="Environment variable SUPABASE_DB_URL belum diatur.",
        )
    # Normalisasi jika masih menggunakan prefix SQLAlchemy
    if db_url.startswith("postgresql+psycopg2://"):
        db_url = db_url.replace("postgresql+psycopg2://", "postgresql://", 1)
    if "sslmode=" not in db_url:
        sep = "&" if "?" in db_url else "?"
        db_url = f"{db_url}{sep}sslmode=require"
    return psycopg2.connect(db_url, cursor_factory=RealDictCursor)


def parse_csv_param(value: Optional[str]) -> list[str]:
    if not value:
        return []
    return [item.strip() for item in value.split(",") if item.strip()]


def percentile(sorted_vals: list[float], q: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return float(sorted_vals[0])
    pos = (len(sorted_vals) - 1) * q
    lo = int(pos)
    hi = min(lo + 1, len(sorted_vals) - 1)
    frac = pos - lo
    return float(sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * frac)


def build_treemap_payload(rows: list[dict]) -> dict:
    """Menyusun node 3-level (Region -> State -> Category) dengan bobot warna sesuai sales."""
    leaf_agg = defaultdict(lambda: {"sales": 0.0, "lead_sum": 0.0, "count": 0})
    for r in rows:
        key = (r["region"], r["state"], r["category"])
        leaf_agg[key]["sales"] += float(r["sales"])
        leaf_agg[key]["lead_sum"] += float(r["lead_time_days"])
        leaf_agg[key]["count"] += 1

    region_sales = defaultdict(float)
    region_weighted_lead = defaultdict(float)
    state_sales = defaultdict(float)
    state_weighted_lead = defaultdict(float)

    leaves = []
    for (region, state, category), agg in leaf_agg.items():
        sales = agg["sales"]
        avg_lead = agg["lead_sum"] / agg["count"] if agg["count"] else 0.0
        region_sales[region] += sales
        region_weighted_lead[region] += sales * avg_lead
        state_sales[(region, state)] += sales
        state_weighted_lead[(region, state)] += sales * avg_lead
        leaves.append((region, state, category, sales, avg_lead))

    ids, labels, parents, values, colors = [], [], [], [], []

    for region in sorted(region_sales.keys()):
        s = region_sales[region]
        avg_l = (region_weighted_lead[region] / s) if s else 0.0
        ids.append(region)
        labels.append(region)
        parents.append("")
        values.append(round(s, 2))
        colors.append(round(avg_l, 2))

    for (region, state) in sorted(state_sales.keys()):
        s = state_sales[(region, state)]
        avg_l = (state_weighted_lead[(region, state)] / s) if s else 0.0
        ids.append(f"{region}|{state}")
        labels.append(state)
        parents.append(region)
        values.append(round(s, 2))
        colors.append(round(avg_l, 2))

    for region, state, category, sales, avg_lead in leaves:
        ids.append(f"{region}|{state}|{category}")
        labels.append(category)
        parents.append(f"{region}|{state}")
        values.append(round(sales, 2))
        colors.append(round(avg_lead, 2))

    return {
        "ids": ids,
        "labels": labels,
        "parents": parents,
        "values": values,
        "colors": colors,
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/filters")
def get_filter_options():
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT DISTINCT order_year, region, state, city, category
                    FROM public.logistics_shipments
                """)
                rows = cur.fetchall()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gagal mengambil filter: {exc}")

    years = sorted({int(r["order_year"]) for r in rows})
    regions = sorted({r["region"] for r in rows})
    categories = sorted({r["category"] for r in rows})

    region_states = defaultdict(set)
    state_cities = defaultdict(set)
    for r in rows:
        region_states[r["region"]].add(r["state"])
        state_cities[r["state"]].add(r["city"])

    return {
        "years": years,
        "regions": regions,
        "categories": categories,
        "region_states": {k: sorted(v) for k, v in region_states.items()},
        "state_cities": {k: sorted(v) for k, v in state_cities.items()},
        "year_min": years[0] if years else None,
        "year_max": years[-1] if years else None,
    }


@app.get("/api/dashboard")
def get_dashboard_data(
    years: Optional[str] = Query(default=None),
    regions: Optional[str] = Query(default=None),
    states: Optional[str] = Query(default=None),
    cities: Optional[str] = Query(default=None),
    categories: Optional[str] = Query(default=None),
):
    year_list = [int(y) for y in parse_csv_param(years) if y.isdigit()]
    region_list = parse_csv_param(regions)
    state_list = parse_csv_param(states)
    city_list = parse_csv_param(cities)
    category_list = parse_csv_param(categories)

    where_clauses = []
    params = []
    if year_list:
        where_clauses.append("order_year = ANY(%s)")
        params.append(year_list)
    if region_list:
        where_clauses.append("region = ANY(%s)")
        params.append(region_list)
    if state_list:
        where_clauses.append("state = ANY(%s)")
        params.append(state_list)
    if city_list:
        where_clauses.append("city = ANY(%s)")
        params.append(city_list)
    if category_list:
        where_clauses.append("category = ANY(%s)")
        params.append(category_list)

    where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                # Baseline seluruh dataset untuk rasio cakupan & progress bar
                cur.execute("""
                    SELECT
                        COUNT(*)::int AS total_rows,
                        COALESCE(SUM(sales), 0)::float AS total_sales,
                        MIN(order_year)::int AS year_min,
                        MAX(order_year)::int AS year_max
                    FROM public.logistics_shipments
                """)
                baseline = cur.fetchone()

                cur.execute(
                    f"""
                    SELECT
                        row_id, order_id, order_date, order_year, lead_time_days,
                        ship_mode, region, state, city, category,
                        sales, quantity, profit
                    FROM public.logistics_shipments
                    {where_sql}
                    """,
                    params,
                )
                rows = cur.fetchall()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gagal memuat data Supabase: {exc}")

    if not rows:
        return {
            "empty": True,
            "meta": {
                "year_min": baseline["year_min"],
                "year_max": baseline["year_max"],
            },
        }

    # --- KPI ---
    lead_times = sorted(int(r["lead_time_days"]) for r in rows)
    total_shipments = len(rows)
    avg_lead = sum(lead_times) / total_shipments
    median_lead = float(median(lead_times))
    p90_lead = percentile(lead_times, 0.9)

    unique_orders = len({r["order_id"] for r in rows})
    total_all = max(int(baseline["total_rows"]), 1)
    share_pct = (total_shipments / total_all) * 100.0

    total_sales = sum(float(r["sales"]) for r in rows)
    avg_sales = total_sales / total_shipments
    sales_share_pct = min(100.0, (total_sales / max(float(baseline["total_sales"]), 1.0)) * 100.0)

    total_profit = sum(float(r["profit"]) for r in rows)
    profit_margin = (total_profit / total_sales * 100.0) if total_sales else 0.0
    loss_orders = sum(1 for r in rows if float(r["profit"]) < 0)

    # --- 1. Map & State Table ---
    state_agg = defaultdict(lambda: {"region": "", "lead_sum": 0.0, "shipments": 0, "sales": 0.0, "profit": 0.0})
    for r in rows:
        st = r["state"]
        state_agg[st]["region"] = r["region"]
        state_agg[st]["lead_sum"] += float(r["lead_time_days"])
        state_agg[st]["shipments"] += 1
        state_agg[st]["sales"] += float(r["sales"])
        state_agg[st]["profit"] += float(r["profit"])

    map_data = []
    state_table = []
    for st, agg in state_agg.items():
        avg_l = agg["lead_sum"] / agg["shipments"]
        state_table.append({
            "region": agg["region"],
            "state": st,
            "shipments": agg["shipments"],
            "avg_lead": round(avg_l, 2),
            "sales": round(agg["sales"], 2),
            "profit": round(agg["profit"], 2),
        })
        code = STATE_ABBREV.get(st)
        if code:
            map_data.append({
                "state": st,
                "state_code": code,
                "avg_lead_time": round(avg_l, 2),
                "shipments": agg["shipments"],
                "sales": round(agg["sales"], 2),
            })

    state_table.sort(key=lambda x: x["avg_lead"], reverse=True)
    slowest_state = max(map_data, key=lambda x: x["avg_lead_time"]) if map_data else None

    # --- 2. Time Series (Year x Ship Mode) ---
    ts_agg = defaultdict(lambda: {"lead_sum": 0.0, "shipments": 0})
    for r in rows:
        key = (int(r["order_year"]), r["ship_mode"])
        ts_agg[key]["lead_sum"] += float(r["lead_time_days"])
        ts_agg[key]["shipments"] += 1

    ts_by_mode = defaultdict(list)
    for (yr, mode), agg in sorted(ts_agg.items()):
        ts_by_mode[mode].append({
            "order_year": yr,
            "avg_lead_time": round(agg["lead_sum"] / agg["shipments"], 2),
            "shipments": agg["shipments"],
        })

    # --- 3. Grouped Bar (Category x Ship Mode) ---
    bar_agg = defaultdict(lambda: {"lead_sum": 0.0, "shipments": 0})
    categories_present = sorted({r["category"] for r in rows})
    ship_modes_present = sorted({r["ship_mode"] for r in rows})
    for r in rows:
        key = (r["category"], r["ship_mode"])
        bar_agg[key]["lead_sum"] += float(r["lead_time_days"])
        bar_agg[key]["shipments"] += 1

    bar_by_mode = {}
    for mode in ship_modes_present:
        bar_by_mode[mode] = []
        for cat in categories_present:
            agg = bar_agg.get((cat, mode))
            if agg and agg["shipments"]:
                bar_by_mode[mode].append({
                    "category": cat,
                    "avg_lead_time": round(agg["lead_sum"] / agg["shipments"], 2),
                    "shipments": agg["shipments"],
                })
            else:
                bar_by_mode[mode].append({
                    "category": cat,
                    "avg_lead_time": None,
                    "shipments": 0,
                })

    # --- 4. Treemap ---
    tree_data = build_treemap_payload(rows)

    # --- 5. Box Plot & Mode Table ---
    box_by_mode = defaultdict(list)
    mode_fin = defaultdict(lambda: {"sales": 0.0, "profit": 0.0})
    for r in rows:
        m = r["ship_mode"]
        box_by_mode[m].append(int(r["lead_time_days"]))
        mode_fin[m]["sales"] += float(r["sales"])
        mode_fin[m]["profit"] += float(r["profit"])

    mode_table = []
    for mode, vals in box_by_mode.items():
        mode_table.append({
            "ship_mode": mode,
            "shipments": len(vals),
            "avg_lead": round(sum(vals) / len(vals), 2),
            "median_lead": float(median(vals)),
            "sales": round(mode_fin[mode]["sales"], 2),
            "profit": round(mode_fin[mode]["profit"], 2),
        })
    mode_table.sort(key=lambda x: x["avg_lead"])

    # --- 6. Scatter Plot (Grouped by Category) ---
    scatter_by_category = defaultdict(lambda: {
        "x": [], "y": [], "quantity": [], "customdata": []
    })
    max_quantity = 1
    for r in rows:
        qty = int(r["quantity"])
        if qty > max_quantity:
            max_quantity = qty
        bucket = scatter_by_category[r["category"]]
        bucket["x"].append(round(float(r["sales"]), 2))
        bucket["y"].append(round(float(r["profit"]), 2))
        bucket["quantity"].append(qty)
        bucket["customdata"].append([
            r["city"], r["state"], r["ship_mode"], int(r["lead_time_days"]), qty
        ])

    # --- 7. Recent 15 Shipments ---
    sorted_recent = sorted(rows, key=lambda r: str(r["order_date"]), reverse=True)[:15]
    recent_shipments = [
        {
            "order_date": str(r["order_date"])[:10],
            "ship_mode": r["ship_mode"],
            "state": r["state"],
            "category": r["category"],
            "lead_time_days": int(r["lead_time_days"]),
            "sales": round(float(r["sales"]), 2),
            "profit": round(float(r["profit"]), 2),
        }
        for r in sorted_recent
    ]

    return {
        "empty": False,
        "meta": {
            "year_min": baseline["year_min"],
            "year_max": baseline["year_max"],
        },
        "kpis": {
            "avg_lead": round(avg_lead, 2),
            "median_lead": round(median_lead, 0),
            "p90_lead": round(p90_lead, 0),
            "total_shipments": total_shipments,
            "unique_orders": unique_orders,
            "share_pct": round(share_pct, 1),
            "total_sales": round(total_sales, 2),
            "avg_sales": round(avg_sales, 2),
            "sales_share_pct": round(sales_share_pct, 1),
            "total_profit": round(total_profit, 2),
            "profit_margin": round(profit_margin, 1),
            "loss_orders": loss_orders,
        },
        "charts": {
            "map_data": map_data,
            "slowest_state": slowest_state,
            "ts_by_mode": dict(ts_by_mode),
            "bar_by_mode": bar_by_mode,
            "ship_modes": ship_modes_present,
            "tree_data": tree_data,
            "box_by_mode": dict(box_by_mode),
            "scatter_by_category": dict(scatter_by_category),
            "max_quantity": max_quantity,
        },
        "tables": {
            "state_table": state_table,
            "mode_table": mode_table,
            "recent_shipments": recent_shipments,
        },
    }