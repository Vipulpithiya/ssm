import { describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";

const requests = vi.hoisted(() => ({
    get: vi.fn(),
    post: vi.fn(),
}));

vi.mock("@/Infrastructure/Api/Index", () => ({ apiClient: requests }));

import { getProfileMutationResult, profileService } from "@/Infrastructure/Profile/ProfileService";

describe("existing UTCLSDMAPI account contracts", () =>
{
    it("maps Profile_Details without changing the server's original picture or user name", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Profile_Details: [ {
            Login_User_Name: "alice", Login_Display_Name: "Alice", Login_Email: "alice@example.org",
            Login_Mobile_No: "+15550002222", Login_Profile_Pic: "picture-value",
        } ] } } });
        await expect(profileService.getDetails()).resolves.toMatchObject({
            Login_User_Name: "alice", Login_Profile_Pic: "picture-value",
        });
        expect(requests.get).toHaveBeenLastCalledWith("/api/Profile/Details", { signal: undefined });
    });

    it("posts the new file-metadata profile contract and accepts confirmed business success", async () =>
    {
        const payload = { Login_User_Name: "alice", Login_Display_Name: "Alice B", Login_Email: "alice@example.org",
            Login_Mobile_No: "+15550002222", File_ID: "12345678-1234-1234-1234-123456789abc",
            File_Name: "picture.png", File_Extension: "png", File_Content_Type: "image/png",
            File_Size: 128, File_Path: "12345678-1234-1234-1234-123456789abc.png" };
        requests.post.mockResolvedValueOnce({ data: { tables: { Profile_Update: [ { ReturnVal: 1, ReturnType: "S", ReturnMessage: "Saved by API|ABC123" } ] } } });
        await expect(profileService.updateDetails(payload)).resolves.toEqual({ message: "Saved by API|ABC123", severity: "success" });
        expect(requests.post).toHaveBeenLastCalledWith("/api/Profile/Update", payload);
    });

    it("rejects HTTP 200 when the procedure reports failure", async () =>
    {
        requests.post.mockResolvedValueOnce({ data: { tables: { Profile_Update: [ { ReturnVal: 0, ReturnMessage: "Email already exists." } ] } } });
        await expect(profileService.updateDetails({ Login_User_Name: "alice", Login_Display_Name: "Alice",
            Login_Email: "same@example.com", Login_Mobile_No: "1234567", File_ID: "", File_Name: "",
            File_Extension: "", File_Content_Type: "", File_Size: 0, File_Path: "" })).rejects.toThrow("Email already exists.");
    });

    it("uses validation errors returned in an HTTP 400 without losing form state", async () =>
    {
        requests.post.mockRejectedValueOnce(new AxiosError("Bad Request", "ERR_BAD_REQUEST", undefined, undefined, {
            data: { success: false, errors: [ { field: "Login_Email", message: "Email is invalid." } ] },
            status: 400,
            statusText: "Bad Request",
            headers: {},
            config: { headers: new AxiosHeaders() },
        }));
        await expect(profileService.updateDetails({ Login_User_Name: "alice", Login_Display_Name: "Alice",
            Login_Email: "invalid", Login_Mobile_No: "1234567", File_ID: "", File_Name: "",
            File_Extension: "", File_Content_Type: "", File_Size: 0, File_Path: "" })).rejects.toThrow("Email is invalid.");
    });

    it("accepts outputParameters and does not leak raw SQL internal errors", () =>
    {
        expect(getProfileMutationResult({ outputParameters: { ResultVal: 1, ResultType: "W", ResultMessage: "Updated" } }, "Profile_Update"))
            .toEqual({ message: "Updated", severity: "warning" });
        expect(() => getProfileMutationResult({ outputParameters: { ResultVal: 0, ResultMessage: "SQL constraint error" } }, "Profile_Update"))
            .toThrow("The server did not confirm the update.");
        expect(() => getProfileMutationResult({ success: false, message: "Validation failed", errors: [ { message: "Name must be unique." } ] }, "Profile_Update"))
            .toThrow("Name must be unique.");
        expect(getProfileMutationResult({ outputParameters: { ResultVal: 1 } }, "Profile_Update"))
            .toEqual({ message: "", severity: "success" });
    });

    it("reads ordered favorites and posts TVP-shaped JSON exactly", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Favorite_Menus: [
            { Login_Favorite_Menu_Code: "B", Login_Favorite_Sort_Order: 2 },
            { Login_Favorite_Menu_Code: "A", Login_Favorite_Sort_Order: 1 },
        ] } } });
        const favorites = await profileService.getFavorites();
        expect(favorites.map((item) => item.Login_Favorite_Menu_Code)).toEqual([ "A", "B" ]);
        const rows = [ { Login_Favorite_Menu_Code: "B", Login_Favorite_Sort_Order: 1 } ];
        requests.post.mockResolvedValueOnce({ data: { outputParameters: { ResultVal: 1, ResultMessage: "Favorites saved." } } });
        await expect(profileService.updateFavorites(rows)).resolves.toEqual({ message: "Favorites saved.", severity: "success" });
        expect(requests.post).toHaveBeenLastCalledWith("/api/Profile/Favorite-Menus/Update", { Favorite_Menus: [ { Menu_Code: "B", Sort_Order: 1 } ] });
    });

    it("reads the full login history from Profile rather than Home activity", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Login_Activity: [ { Login_At: "2026-10-09T10:00:00+05:30", Login_IP: "203.0.113.1" } ] } } });
        await expect(profileService.getLoginActivity()).resolves.toHaveLength(1);
        expect(requests.get).toHaveBeenLastCalledWith("/api/Profile/Login-Activity", { signal: undefined });
    });
});
