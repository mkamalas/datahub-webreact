import { atom } from 'recoil';

export const shareScope = atom({
    key: 'shareScope',
    default: {
        react: {
            '17.0.1': {
                get: () => Promise.resolve().then(() => () => require('react')), // eslint-disable-line global-require
            },
        },
        'react-dom': {
            '17.0.1': {
                get: () => Promise.resolve().then(() => () => require('react-dom')), // eslint-disable-line global-require
            },
        },
        'styled-components': {
            '5.2.1': {
                get: () => Promise.resolve().then(() => () => require('styled-components')), // eslint-disable-line global-require
            },
        },
        'prop-types': {
            '15.7.2': {
                get: () => Promise.resolve().then(() => () => require('prop-types')), // eslint-disable-line global-require
            },
        },
    },
    dangerouslyAllowMutability: true,
});
