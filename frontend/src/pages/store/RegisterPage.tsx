import React from 'react';
import { LoginPage } from './LoginPage';

export const RegisterPage: React.FC = () => {
  return (
    <LoginPage
      heading="Create Your Customer Account"
      subtitle="Verify your email with a 6-digit code and set your password to start ordering."
      defaultMode="register"
    />
  );
};
