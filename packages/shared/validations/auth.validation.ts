import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';
import { PASSWORD_REQUIREMENTS } from '../constants/auth.constants';

export const loginSchema = yup.object().shape({
  email: yup
    .string()
    .required('Email is required')
    .email('Invalid email format')
    .test('is-email', 'Invalid email format', value => 
      ValidatorUtil.isEmail(value || '')
    )
    .transform((value) => ValidatorUtil.normalizeEmail(value)),
  password: yup
    .string()
    .required('Password is required')
    .min(PASSWORD_REQUIREMENTS.minLength, `Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`),
  rememberMe: yup.boolean().default(false),
  twoFactorCode: yup
    .string()
    .optional()
    .when('$requiresTwoFactor', {
      is: true,
      then: yup
        .string()
        .required('Two-factor code is required')
        .length(6, 'Code must be 6 digits')
        .matches(/^\d+$/, 'Code must contain only digits'),
    }),
});

export const registerSchema = yup.object().shape({
  email: yup
    .string()
    .required('Email is required')
    .email('Invalid email format')
    .test('is-email', 'Invalid email format', value => 
      ValidatorUtil.isEmail(value || '')
    )
    .test('is-disposable', 'Disposable email addresses are not allowed', value => 
      ValidatorUtil.isEmail(value || '', { allowDisposable: false })
    )
    .transform((value) => ValidatorUtil.normalizeEmail(value)),
  username: yup
    .string()
    .required('Username is required')
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .matches(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .test('is-lowercase', 'Username must be lowercase', value => 
      value === value?.toLowerCase()
    ),
  password: yup
    .string()
    .required('Password is required')
    .min(PASSWORD_REQUIREMENTS.minLength, `Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`)
    .test('is-strong', 'Password is too weak', value => 
      ValidatorUtil.isStrongPassword(value || '', PASSWORD_REQUIREMENTS)
    ),
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords must match'),
  firstName: yup
    .string()
    .required('First name is required')
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be at most 50 characters')
    .matches(/^[a-zA-Z\s]+$/, 'First name can only contain letters and spaces'),
  lastName: yup
    .string()
    .required('Last name is required')
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be at most 50 characters')
    .matches(/^[a-zA-Z\s]+$/, 'Last name can only contain letters and spaces'),
  agreeToTerms: yup
    .boolean()
    .required('You must agree to the terms and conditions')
    .oneOf([true], 'You must agree to the terms and conditions'),
  agreeToPrivacy: yup
    .boolean()
    .required('You must agree to the privacy policy')
    .oneOf([true], 'You must agree to the privacy policy'),
  marketingEmails: yup.boolean().default(false),
});

export const forgotPasswordSchema = yup.object().shape({
  email: yup
    .string()
    .required('Email is required')
    .email('Invalid email format')
    .test('is-email', 'Invalid email format', value => 
      ValidatorUtil.isEmail(value || '')
    )
    .transform((value) => ValidatorUtil.normalizeEmail(value)),
});

export const resetPasswordSchema = yup.object().shape({
  token: yup.string().required('Token is required'),
  password: yup
    .string()
    .required('Password is required')
    .min(PASSWORD_REQUIREMENTS.minLength, `Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`)
    .test('is-strong', 'Password is too weak', value => 
      ValidatorUtil.isStrongPassword(value || '', PASSWORD_REQUIREMENTS)
    ),
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords must match'),
});

export const changePasswordSchema = yup.object().shape({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: yup
    .string()
    .required('New password is required')
    .min(PASSWORD_REQUIREMENTS.minLength, `New password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`)
    .test('is-strong', 'New password is too weak', value => 
      ValidatorUtil.isStrongPassword(value || '', PASSWORD_REQUIREMENTS)
    )
    .notOneOf(
      [yup.ref('currentPassword')], 
      'New password must be different from current password'
    ),
  confirmPassword: yup
    .string()
    .required('Please confirm your new password')
    .oneOf([yup.ref('newPassword')], 'Passwords must match'),
});

export const updateProfileSchema = yup.object().shape({
  firstName: yup
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be at most 50 characters')
    .matches(/^[a-zA-Z\s]+$/, 'First name can only contain letters and spaces')
    .optional()
    .nullable(),
  lastName: yup
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be at most 50 characters')
    .matches(/^[a-zA-Z\s]+$/, 'Last name can only contain letters and spaces')
    .optional()
    .nullable(),
  bio: yup
    .string()
    .max(500, 'Bio must be at most 500 characters')
    .optional()
    .nullable(),
  phoneNumber: yup
    .string()
    .test('is-phone', 'Invalid phone number format', value => 
      !value || ValidatorUtil.isPhoneNumber(value)
    )
    .optional()
    .nullable(),
  dateOfBirth: yup
    .date()
    .max(new Date(), 'Date of birth cannot be in the future')
    .test('is-adult', 'You must be at least 13 years old', value => {
      if (!value) return true;
      const age = new Date().getFullYear() - value.getFullYear();
      return age >= 13;
    })
    .optional()
    .nullable(),
  website: yup
    .string()
    .url('Invalid URL format')
    .test('is-url', 'Invalid URL format', value => 
      !value || ValidatorUtil.isURL(value)
    )
    .optional()
    .nullable(),
  location: yup
    .string()
    .max(100, 'Location must be at most 100 characters')
    .optional()
    .nullable(),
  occupation: yup
    .string()
    .max(100, 'Occupation must be at most 100 characters')
    .optional()
    .nullable(),
  education: yup
    .string()
    .max(100, 'Education must be at most 100 characters')
    .optional()
    .nullable(),
  relationshipStatus: yup
    .string()
    .oneOf(['single', 'married', 'relationship', 'complicated', ''],
      'Invalid relationship status'
    )
    .optional()
    .nullable(),
});

export const emailVerificationSchema = yup.object().shape({
  token: yup.string().required('Verification token is required'),
});

export const twoFactorSchema = yup.object().shape({
  code: yup
    .string()
    .required('Two-factor code is required')
    .length(6, 'Code must be 6 digits')
    .matches(/^\d+$/, 'Code must contain only digits'),
});

export const socialLoginSchema = yup.object().shape({
  provider: yup
    .string()
    .required('Provider is required')
    .oneOf(['google', 'facebook', 'twitter', 'apple', 'github'], 'Invalid provider'),
  token: yup.string().required('Token is required'),
  redirectUri: yup
    .string()
    .url('Invalid URL format')
    .test('is-url', 'Invalid URL format', value => 
      ValidatorUtil.isURL(value || '')
    )
    .optional(),
});

export const emailChangeSchema = yup.object().shape({
  currentPassword: yup.string().required('Current password is required'),
  newEmail: yup
    .string()
    .required('New email is required')
    .email('Invalid email format')
    .test('is-email', 'Invalid email format', value => 
      ValidatorUtil.isEmail(value || '')
    )
    .test('is-disposable', 'Disposable email addresses are not allowed', value => 
      ValidatorUtil.isEmail(value || '', { allowDisposable: false })
    )
    .transform((value) => ValidatorUtil.normalizeEmail(value))
    .notOneOf(
      [yup.ref('currentPassword')], 
      'New email must be different from current email'
    ),
});

export const sessionManagementSchema = yup.object().shape({
  sessionId: yup.string().required('Session ID is required'),
});

export const exportDataSchema = yup.object().shape({
  format: yup
    .string()
    .oneOf(['json', 'csv', 'pdf'], 'Invalid format')
    .default('json'),
  include: yup
    .array()
    .of(yup.string().oneOf(['profile', 'posts', 'messages', 'contacts', 'preferences']))
    .min(1, 'At least one data type must be selected')
    .default(['profile']),
  startDate: yup.date().optional(),
  endDate: yup.date().optional(),
});

export const deleteAccountSchema = yup.object().shape({
  password: yup.string().required('Password is required'),
  reason: yup
    .string()
    .max(500, 'Reason must be at most 500 characters')
    .optional(),
  feedback: yup
    .string()
    .max(1000, 'Feedback must be at most 1000 characters')
    .optional(),
});

// Dynamic validation based on feature flags
export const createDynamicAuthSchema = (context: any) => {
  return yup.object().shape({
    // Base fields
    email: yup
      .string()
      .required('Email is required')
      .email('Invalid email format')
      .test('is-email', 'Invalid email format', value => 
        ValidatorUtil.isEmail(value || '')
      ),
    
    // Conditionally require two-factor based on context
    ...(context.requiresTwoFactor ? {
      twoFactorCode: yup
        .string()
        .required('Two-factor code is required')
        .length(6, 'Code must be 6 digits')
        .matches(/^\d+$/, 'Code must contain only digits')
    } : {})
  });
};