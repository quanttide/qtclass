package handler

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
)

// User 身份云账号信息。本服务只取判定与留痕要用的三个字段，
// 其余（邮箱、手机号）不落本地，避免把身份数据抄一份。
type User struct {
	Sub      string `json:"sub"`
	Username string `json:"username"`
	Nickname string `json:"nickname"`
	// Role 角色 ID（身份云给：空=普通用户，admin=管理员）。本服务不另立管理员名单，
	// 谁算管理员一律以身份云为准，撤权也在那边做。
	Role string `json:"role"`
}

// IsAdmin 角色是否管理员。
func (u User) IsAdmin() bool { return u.Role == "admin" }

var (
	// ErrUnauthorized 无凭据，或身份云判为无效
	ErrUnauthorized = errors.New("unauthorized")
	// ErrAuthUpstream 身份云不可用。身份判定不本地化，上游挂了就报上游故障，不自行放行
	ErrAuthUpstream = errors.New("auth upstream unavailable")
)

// UserInfo 拿 Bearer 凭据向身份云取账号信息（qtcloud-auth `/userinfo`）。
// 返回 ErrUnauthorized 表示凭据无效，ErrAuthUpstream 表示上游故障——两者对调用方的含义不同。
func (c *AuthClient) UserInfo(ctx context.Context, authorization string) (User, error) {
	if !strings.HasPrefix(strings.ToLower(authorization), "bearer ") {
		return User{}, ErrUnauthorized
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.BaseURL+"/userinfo", nil)
	if err != nil {
		return User{}, ErrAuthUpstream
	}
	req.Header.Set("Authorization", authorization)

	resp, err := c.HTTPClient().Do(req)
	if err != nil {
		return User{}, ErrAuthUpstream
	}
	defer resp.Body.Close() //nolint:errcheck

	if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden {
		return User{}, ErrUnauthorized
	}
	if resp.StatusCode != http.StatusOK {
		return User{}, ErrAuthUpstream
	}

	var user User
	if err := json.NewDecoder(resp.Body).Decode(&user); err != nil {
		return User{}, ErrAuthUpstream
	}
	// 没有 sub 就等于没有身份：不拿用户名当主键，也不放行
	if user.Sub == "" {
		return User{}, ErrAuthUpstream
	}
	return user, nil
}

// HTTPClient 身份云调用用的客户端（测试可替换）
func (c *AuthClient) HTTPClient() *http.Client {
	if c.Client != nil {
		return c.Client
	}
	return http.DefaultClient
}
