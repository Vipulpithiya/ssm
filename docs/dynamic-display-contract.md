# Display values owned by TESTAPI — verified 2026-10-12

SSM does **not** replace delimiters, add punctuation, derive a different image/icon from a menu name, or remove website text from API-provided display strings. These fields are rendered as **text**, never interpreted as HTML. Client-side fallback labels only apply where the field is absent/null.

| UI | Live endpoint and result set | Source fields |
| --- | --- | --- |
| Home favorite shortcut | `GET /api/Home/Initialize`: `Home_Page_Favorite_Menus` | `Menu_Name`, `Menu_Parent_Path`, `Menu_Icon`, `Login_Favorite_Sort_Order` |
| Home recent shortcut | `GET /api/Home/Activity`: `Home_Recent_Menus` | `Menu_Name`, `Menu_Parent_Path`, `Menu_Icon`, `Login_Recent_Last_Opened_At` |
| Home greeting | `GET /api/Home/Initialize`: `Home_Page_User` | `Login_Greeting`, `Login_Display_Name`, `Login_Email`, `Login_Mobile_No` |
| Sidebar and leaf-screen description | `GET /api/Login/Branch/Menu`: `Login_Branch_Menus` | `Menu_Name`, `Menu_Description`, `Menu_Icon`, `Menu_Sort_Order`, `Menu_Parent_Code` |
| Action toolbar | `GET /api/Login/Branch/Menu`: `Login_Branch_Menus_Actions` | `Action_Name`, `Action_Icon`, `Action_Code`, `Menu_Action_Route` |
| Login page | `GET /api/Login/Page/Settings`: `Login_Page_Settings` | `Login_Page_Welcome_Text`, `Login_Page_Narration`, `Login_Page_Left_Image`, `Login_Page_Right_Image` |
| Branding/footer | `GET /api/Login/Brand/Settings`: `Brand_Settings` | `Brand_Powered_By_Text`, `Brand_Promotional_Text`, `Brand_Footer_Left_Text`, `Brand_Footer_Right_Text`, logos |

Examples of exact display values: `Masters / Inventory` stays `Masters / Inventory`; `Product.` stays `Product.`; `.` stays `.`. A `<script>` value remains ordinary visible text. No client-side slash-to-arrow conversion, URL removal, auto-generated greeting comma, or inferred Home menu icons.

The interface still contains its own **controls and labels** (Sign in, Save, Loading, navigation, validation and errors) because the listed endpoints do not supply those labels. Date/time relative descriptions are UI formatting of the returned timestamps, not editable database text. Unknown nonempty `Menu_Icon` / `Action_Icon` identifiers cannot be executed as HTML: only registered API icon identifiers are supported. See [icon-values.md](icon-values.md).

Always verify contracts against **live** `https://www.citl.co.in/TESTAPI/swagger/v1/swagger.json` rather than assuming the checked-in Swagger snapshot is current. No direct database writes were performed.
