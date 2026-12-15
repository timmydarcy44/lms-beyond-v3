import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireJessicaStudio } from "@/lib/auth/require-jessica-studio";
import {
  JESSICA_CONTENTIN_PROFILE_ID,
  jessicaCatalogItemsOrFilter,
} from "@/lib/jessica-contentin/catalog-ownership";

export async function GET(request: NextRequest) {
  const _sa = await requireJessicaStudio();
  if (!_sa.ok) return _sa.response;
  try {
    const supabase = getServiceRoleClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase non configuré" },
        { status: 500 }
      );
    }

    // Récupérer tous les catalog_items de Jessica Contentin
    const { data: catalogItems, error } = await supabase
      .from("catalog_items")
      .select("id, title, item_type, price, is_active")
      .or(jessicaCatalogItemsOrFilter(JESSICA_CONTENTIN_PROFILE_ID))
      .eq("is_active", true)
      .order("title", { ascending: true });

    if (error) {
      console.error("[admin/jessica-catalog-items] Error:", error);
      return NextResponse.json(
        { error: "Erreur lors de la récupération des items" },
        { status: 500 }
      );
    }

    return NextResponse.json({ items: catalogItems || [] });
  } catch (error) {
    console.error("[admin/jessica-catalog-items] Error:", error);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

