import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {}

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#fff7f8] px-6 text-center">
          <div className="max-w-md rounded-[2rem] border border-rose-100 bg-white p-8 shadow-[0_24px_80px_rgba(190,18,60,0.14)]">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500 text-2xl text-white">💖</div>
            <h1 className="text-3xl font-extrabold text-[#381227]">Start creating your surprise</h1>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Something in this saved gift could not be opened, but your creator is ready.
            </p>
            <button
              onClick={() => {
                localStorage.removeItem('mothersDayCard');
                window.location.href = '/';
              }}
              className="mt-6 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-3 font-bold text-white shadow-lg shadow-rose-500/25"
            >
              Start creating 💖
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
