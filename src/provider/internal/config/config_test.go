package config

import "testing"

func TestAuthJWKSDefaultsToAuthBase(t *testing.T) {
	c := &Config{APIBaseURL: "https://api.example.com"}
	if got, want := c.AuthJWKS(), "https://api.example.com/qtcloud-auth/jwks"; got != want {
		t.Fatalf("AuthJWKS = %q, want %q", got, want)
	}
}

func TestAuthJWKSOverride(t *testing.T) {
	c := &Config{APIBaseURL: "https://api.example.com", AuthJWKSURL: "https://auth.example.com/jwks"}
	if got := c.AuthJWKS(); got != "https://auth.example.com/jwks" {
		t.Fatalf("AuthJWKS = %q", got)
	}
}

func TestLearnBase_DefaultsToGatewayDerivedPath(t *testing.T) {
	c := &Config{APIBaseURL: "https://api.quanttide.com/"}
	if got, want := c.LearnBase(), "https://api.quanttide.com/qtcloud-learn"; got != want {
		t.Fatalf("LearnBase = %q, want %q", got, want)
	}
}

func TestLearnBase_ExplicitInternalDirectWins(t *testing.T) {
	c := &Config{
		APIBaseURL:   "https://api.quanttide.com",
		LearnBaseURL: "https://qtcloudarn-prod.example.cn-hangzhou.fcapp.run/",
	}
	if got, want := c.LearnBase(), "https://qtcloudarn-prod.example.cn-hangzhou.fcapp.run"; got != want {
		t.Fatalf("LearnBase = %q, want %q", got, want)
	}
}
